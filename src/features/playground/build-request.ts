import type { Method } from "../../../shared/endpoints";
import type { MessageKey } from "../../i18n/schema";
import type { AuthType, BodyMode, Pair } from "./types";

export interface RequestConfig {
  path: string;
  method: Method;
  params: Pair[];
  headers: Pair[];
  authType: AuthType;
  username: string;
  password: string;
  token: string;
  bodyMode: BodyMode;
  body: string;
  formRows: Pair[];
  followRedirect: boolean;
  onResponseStart: () => void;
}

export function buildRequest(
  config: Omit<RequestConfig, "onResponseStart">,
  origin: string,
  t: (key: MessageKey) => string,
) {
  const {
    path,
    method,
    params,
    headers,
    authType,
    username,
    password,
    token,
    bodyMode,
    body,
    formRows,
  } = config;
  if (!path.startsWith("/") || path.startsWith("//")) throw new Error(t("errorPath"));
  const url = new URL(path, origin);
  if (url.origin !== origin) throw new Error(t("errorCrossOrigin"));
  for (const item of params)
    if (item.key.trim()) url.searchParams.append(item.key.trim(), item.value);
  const requestHeaders = new Headers();
  for (const item of headers) if (item.key.trim()) requestHeaders.set(item.key.trim(), item.value);
  if (authType === "basic")
    requestHeaders.set(
      "authorization",
      "Basic " +
        btoa(
          Array.from(new TextEncoder().encode(username + ":" + password), (byte) =>
            String.fromCharCode(byte),
          ).join(""),
        ),
    );
  if (authType === "bearer") requestHeaders.set("authorization", "Bearer " + token);
  let payload: BodyInit | undefined;
  if (method !== "GET" && method !== "HEAD" && method !== "OPTIONS" && bodyMode !== "none") {
    if (bodyMode === "json") {
      if (!requestHeaders.has("content-type"))
        requestHeaders.set("content-type", "application/json");
      payload = body;
    } else if (bodyMode === "text") {
      if (!requestHeaders.has("content-type"))
        requestHeaders.set("content-type", "text/plain; charset=utf-8");
      payload = body;
    } else if (bodyMode === "binary") {
      requestHeaders.set("content-type", "application/octet-stream");
      payload = body;
    } else if (bodyMode === "form") {
      const data = new URLSearchParams();
      for (const item of formRows) if (item.key) data.append(item.key, item.value);
      payload = data;
      requestHeaders.set("content-type", "application/x-www-form-urlencoded");
    } else if (bodyMode === "multipart") {
      const data = new FormData();
      for (const item of formRows) if (item.key) data.append(item.key, item.value);
      payload = data;
      requestHeaders.delete("content-type");
    }
  }
  return { url, requestHeaders, ...(payload === undefined ? {} : { payload }) };
}
