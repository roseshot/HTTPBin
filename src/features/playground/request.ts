import { createSignal, onSettled } from "solid-js";
import { buildRequest, type RequestConfig } from "./build-request";
import { getI18n } from "../../i18n/context";
import type { Result, Timeline } from "./types";
import { isUnexpectedHtmlResponse } from "./response-content";
import { captureRequest, type CapturedRequest } from "./request-exchange";

export function createRequest(config: () => RequestConfig) {
  const { t, formatNumber } = getI18n();
  const [result, writeResult] = createSignal<Result | null>(null);
  let activeImageUrl: string | undefined;
  const setResult = (next: Result | null) => {
    if (activeImageUrl && activeImageUrl !== next?.imageUrl) URL.revokeObjectURL(activeImageUrl);
    activeImageUrl = next?.imageUrl;
    writeResult(next);
  };
  const [sentRequest, setSentRequest] = createSignal<CapturedRequest | null>(null);
  const [errorMessage, setErrorMessage] = createSignal("");
  const [loading, setLoading] = createSignal(false);
  let controllerRef: AbortController | null = null;
  onSettled(() => () => {
    controllerRef?.abort();
    controllerRef = null;
    if (activeImageUrl) URL.revokeObjectURL(activeImageUrl);
  });

  const makeRequest = () => buildRequest(config(), window.location.origin, t);

  const sendRequest = async () => {
    const { method, followRedirect, onResponseStart } = config();
    setErrorMessage("");
    let input: ReturnType<typeof makeRequest>;
    try {
      input = makeRequest();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : t("errorRequest"));
      return;
    }
    controllerRef?.abort();
    const controller = new AbortController();
    controllerRef = controller;
    setLoading(true);
    setResult(null);
    setSentRequest(captureRequest(input.url, method, input.requestHeaders, input.payload));
    onResponseStart();
    const start = performance.now();
    try {
      const response = await fetch(input.url, {
        method,
        headers: input.requestHeaders,
        ...(input.payload === undefined ? {} : { body: input.payload }),
        redirect: followRedirect ? "follow" : "manual",
        signal: controller.signal,
      });
      if (controller.signal.aborted || controllerRef !== controller) {
        await response.body?.cancel();
        return;
      }
      const headersList = Array.from(response.headers.entries());
      const type = response.headers.get("content-type") || "application/octet-stream";
      const unexpectedHtml = isUnexpectedHtmlResponse(type, response.status, input.url.pathname);
      let text = "";
      let count = 0;
      let size = 0;
      const chunks: Uint8Array[] = [];
      const isImage = type.startsWith("image/");
      let decodedBytes = 0;
      const previewLimit = 2 * 1024 * 1024;
      const timeline: Timeline[] = [
        { time: Math.round(performance.now() - start), label: t("headersReceived") },
      ];
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      if (reader) {
        while (true) {
          const { value, done } = await reader.read();
          if (controller.signal.aborted || controllerRef !== controller) return;
          if (done) break;
          size += value.byteLength;
          count++;
          if (isImage) chunks.push(value);
          if (!isImage && !unexpectedHtml && decodedBytes < previewLimit) {
            const slice = value.subarray(0, previewLimit - decodedBytes);
            decodedBytes += slice.byteLength;
            text += decoder.decode(slice, { stream: true });
          }
          timeline.push({
            time: Math.round(performance.now() - start),
            label:
              t("chunk") + " " + count + " · " + formatNumber(value.byteLength) + " " + t("bytes"),
          });
          if (!isImage) {
            setResult({
              status: response.status,
              statusText: response.statusText,
              elapsed: Math.round(performance.now() - start),
              headers: headersList,
              text,
              bytes: size,
              contentType: type,
              finalUrl: response.url,
              redirected: response.redirected,
              chunks: count,
              timeline: [...timeline],
              unexpectedHtml,
            });
          }
        }
        text += decoder.decode();
      }
      let imageUrl: string | undefined;
      if (type.startsWith("image/") && chunks.length) {
        const merged = new Uint8Array(size);
        let index = 0;
        for (const chunk of chunks) {
          merged.set(chunk, index);
          index += chunk.byteLength;
        }
        imageUrl = URL.createObjectURL(new Blob([merged.buffer as ArrayBuffer], { type }));
      }
      if (controller.signal.aborted || controllerRef !== controller) {
        if (imageUrl) URL.revokeObjectURL(imageUrl);
        return;
      }
      const warning =
        response.type === "opaqueredirect"
          ? t("opaqueWarning")
          : response.redirected
            ? t("redirectWarning")
            : undefined;
      setResult({
        status: response.status,
        statusText: response.statusText,
        elapsed: Math.round(performance.now() - start),
        headers: headersList,
        text,
        bytes: size,
        contentType: type,
        ...(imageUrl === undefined ? {} : { imageUrl }),
        finalUrl: response.url,
        redirected: response.redirected,
        chunks: count,
        timeline,
        unexpectedHtml,
        ...(warning === undefined ? {} : { warning }),
      });
    } catch (error) {
      if (!controller.signal.aborted && controllerRef === controller)
        setErrorMessage(error instanceof Error ? error.message : t("errorFailed"));
    } finally {
      if (controllerRef === controller) {
        setLoading(false);
        controllerRef = null;
      }
    }
  };

  const cancelRequest = () => controllerRef?.abort();
  const resetRequest = () => {
    controllerRef?.abort();
    controllerRef = null;
    setLoading(false);
    setResult(null);
    setSentRequest(null);
    setErrorMessage("");
  };

  return {
    get result() {
      return result();
    },
    get sentRequest() {
      return sentRequest();
    },
    get errorMessage() {
      return errorMessage();
    },
    get loading() {
      return loading();
    },
    setErrorMessage,
    makeRequest,
    sendRequest,
    cancelRequest,
    resetRequest,
  };
}
