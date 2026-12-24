import { createMemo, createSignal, For, onSettled, Show } from "solid-js";
import { getI18n } from "../../i18n/context";
import {
  formatRequest,
  loadRequestTool,
  requestTools,
  saveRequestTool,
  type RequestTool,
} from "./request-snippets";
import { formatExchange } from "./request-exchange";
import type { PlaygroundModel } from "./playground";
export default function RequestActions(props: { model: PlaygroundModel }) {
  const { t } = getI18n();
  const { draft, request, update } = props.model;
  const [selectedTool, setSelectedTool] = createSignal<RequestTool>(
    loadRequestTool((key) => localStorage.getItem(key)),
  );
  const [copied, setCopied] = createSignal<"request" | "exchange" | null>(null);
  const label = createMemo(
    () => requestTools.find((tool) => tool.id === selectedTool())?.label ?? "cURL",
  );
  let timer: ReturnType<typeof setTimeout> | undefined;
  let disposed = false;
  onSettled(() => () => {
    disposed = true;
    clearTimeout(timer);
  });
  async function copy(kind: "request" | "exchange") {
    try {
      let text: string;
      if (kind === "request") {
        const input = request.makeRequest();
        text = formatRequest(selectedTool(), {
          url: input.url,
          method: draft.method,
          headers: input.requestHeaders,
          payload: input.payload,
          followRedirects: draft.followRedirect,
        });
      } else {
        const sent = request.sentRequest,
          result = request.result;
        if (!sent || !result) return;
        text = formatExchange(sent, result);
      }
      await navigator.clipboard.writeText(text);
      if (disposed) return;
      setCopied(kind);
      clearTimeout(timer);
      timer = setTimeout(() => setCopied(null), 1800);
    } catch (error) {
      if (!disposed)
        request.setErrorMessage(error instanceof Error ? error.message : t("errorCopy"));
    }
  }
  return (
    <>
      <label class="checkbox-row">
        <input
          type="checkbox"
          checked={draft.followRedirect}
          onChange={(event) => update("followRedirect", event.currentTarget.checked)}
        />{" "}
        {t("followRedirects")}
      </label>
      <div class="request-actions">
        <div class="copy-split">
          <button type="button" class="solid-button" onClick={() => void copy("request")}>
            {copied() === "request" ? t("copied") : t("copyCurl").replace("cURL", label())}
          </button>
          <select
            class="native-select copy-format"
            aria-label="Request snippet format"
            value={selectedTool()}
            onChange={(event) => {
              const next = event.currentTarget.value as RequestTool;
              setSelectedTool(next);
              saveRequestTool(next, (key, value) => localStorage.setItem(key, value));
            }}
          >
            <For each={requestTools}>{(tool) => <option value={tool.id}>{tool.label}</option>}</For>
          </select>
        </div>
        <button
          type="button"
          class="solid-button copy-exchange"
          disabled={!request.sentRequest || !request.result || request.loading}
          onClick={() => void copy("exchange")}
        >
          {copied() === "exchange" ? t("copied") : t("copyExchange")}
        </button>
        <button
          type="button"
          class="solid-button primary send"
          disabled={request.loading}
          onClick={() => void request.sendRequest()}
        >
          {request.loading ? t("sending") : t("send")} →
        </button>
        <Show when={request.loading}>
          <button
            type="button"
            class="icon-button"
            aria-label={t("cancel")}
            onClick={request.cancelRequest}
          >
            ×
          </button>
        </Show>
      </div>
      <Show when={request.errorMessage}>
        <p class="tooltip-error" role="alert">
          {request.errorMessage}
        </p>
      </Show>
    </>
  );
}
