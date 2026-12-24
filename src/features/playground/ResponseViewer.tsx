import { createMemo, createSignal, For, Show } from "solid-js";
import Tabs from "../../components/ui/Tabs";
import { getI18n } from "../../i18n/context";
import type { PlaygroundModel } from "./playground";
import type { ResponseTab } from "./types";
import { jsonCellText, parseJsonTable } from "./json-table";
function contentKind(type: string) {
  if (type.startsWith("application/json-seq") || type.startsWith("application/jose")) return "TEXT";
  if (type.includes("json")) return "JSON";
  if (type.startsWith("image/")) return "IMAGE";
  if (type.includes("text/") || type.includes("xml") || type.startsWith("application/linkset"))
    return "TEXT";
  return "BINARY";
}
export default function ResponseViewer(props: { model: PlaygroundModel }) {
  const { t, formatNumber } = getI18n();
  const { draft, request, update } = props.model;
  const [jsonView, setJsonView] = createSignal<"table" | "raw">("table");
  const result = () => request.result;
  const table = createMemo(() => {
    const r = result();
    return !request.loading && r && contentKind(r.contentType) === "JSON" && r.text
      ? parseJsonTable(r.text)
      : null;
  });
  const columns = createMemo(() => {
    const data = table();
    return !data
      ? []
      : data.kind === "object"
        ? [t("key"), t("value")]
        : data.kind === "array"
          ? ["#", t("value")]
          : data.kind === "scalar"
            ? [t("value")]
            : data.columns;
  });
  const tabs = createMemo(
    () =>
      [
        { value: "body", label: t("body") },
        { value: "headers", label: t("headers"), count: result()?.headers.length ?? 0 },
        { value: "timeline", label: t("timeline"), count: result()?.chunks ?? 0 },
      ] satisfies { value: ResponseTab; label: string; count?: number }[],
  );
  return (
    <>
      <div class="response-summary">
        <div class="caption">{t("response")}</div>
        <Show when={result()}>
          {(r) => (
            <div class="response-meta">
              <span class={["response-code", { bad: r().status >= 400 || r().status === 0 }]}>
                {r().status || "Opaque"}
              </span>
              <span>{r().elapsed} ms</span>
              <span>{formatNumber(r().bytes)} B</span>
            </div>
          )}
        </Show>
      </div>
      <Show
        when={result()}
        fallback={
          <div class="response-placeholder" style={{ "margin-top": "18px" }}>
            <strong>{t("responsePlaceholder")}</strong>
            <p>{t("responsePlaceholderHelp")}</p>
          </div>
        }
      >
        {(r) => (
          <div class="response-tabs">
            <Tabs
              value={draft.responseTab}
              options={tabs()}
              onChange={(value) => update("responseTab", value)}
              label={t("response")}
            >
              {(tab) => {
                if (tab === "headers")
                  return (
                    <div class="doc-table">
                      <For
                        each={r().headers}
                        fallback={<div class="doc-row">{t("noHeaders")}</div>}
                      >
                        {(entry) => (
                          <div class="doc-row">
                            <code>{entry[0]}</code>
                            <span class="header-value">{entry[1]}</span>
                          </div>
                        )}
                      </For>
                    </div>
                  );
                if (tab === "timeline")
                  return (
                    <div class="timeline">
                      <For each={r().timeline}>
                        {(event) => (
                          <div class="timeline-item">
                            <strong>{event.time} ms</strong>
                            {event.label}
                          </div>
                        )}
                      </For>
                    </div>
                  );
                return (
                  <>
                    <div class="response-body-toolbar">
                      <div class="editor-label">
                        {t("format")}: <strong>{contentKind(r().contentType)}</strong> ·{" "}
                        {r().contentType}
                      </div>
                      <Show when={table()}>
                        <fieldset class="json-view-switch" aria-label={t("format")}>
                          <button
                            type="button"
                            aria-pressed={jsonView() === "table" ? "true" : "false"}
                            onClick={() => setJsonView("table")}
                          >
                            {t("table")}
                          </button>
                          <button
                            type="button"
                            aria-pressed={jsonView() === "raw" ? "true" : "false"}
                            onClick={() => setJsonView("raw")}
                          >
                            {t("raw")}
                          </button>
                        </fieldset>
                      </Show>
                    </div>
                    <Show
                      when={!r().unexpectedHtml}
                      fallback={
                        <div class="response-placeholder" aria-live="polite">
                          <strong>{t("unexpectedHtmlTitle")}</strong>
                          <p>{t("unexpectedHtmlHelp")}</p>
                        </div>
                      }
                    >
                      <Show
                        when={!r().imageUrl}
                        fallback={
                          <img class="image-preview" src={r().imageUrl} alt={t("imagePreview")} />
                        }
                      >
                        <Show
                          when={contentKind(r().contentType) !== "BINARY"}
                          fallback={
                            <div class="empty-note">
                              {t("binaryReceived")} ({formatNumber(r().bytes)} B)
                            </div>
                          }
                        >
                          <Show
                            when={jsonView() === "table" && table()}
                            fallback={<pre class="result-body">{r().text || t("emptyBody")}</pre>}
                          >
                            {(data) => (
                              <div>
                                <div class="json-table-scroll">
                                  <table class="json-table" aria-label={t("response") + " JSON"}>
                                    <thead>
                                      <tr>
                                        <For each={columns()}>
                                          {(name) => <th scope="col">{name}</th>}
                                        </For>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      <For each={data().rows}>
                                        {(row) => (
                                          <tr>
                                            <For each={row}>
                                              {(value) => (
                                                <td>
                                                  <span class="json-cell">
                                                    {jsonCellText(value)}
                                                  </span>
                                                </td>
                                              )}
                                            </For>
                                          </tr>
                                        )}
                                      </For>
                                    </tbody>
                                  </table>
                                </div>
                                <Show when={!data().rows.length}>
                                  <p class="result-hint">{t("tableEmpty")}</p>
                                </Show>
                                <Show when={data().truncated}>
                                  <p class="result-hint">{t("tablePreview")}</p>
                                </Show>
                              </div>
                            )}
                          </Show>
                        </Show>
                      </Show>
                    </Show>
                    <Show when={r().warning}>
                      <p class="result-hint">{r().warning}</p>
                    </Show>
                    <Show when={r().redirected}>
                      <p class="result-hint">
                        {t("finalUrl")}: {r().finalUrl}
                      </p>
                    </Show>
                  </>
                );
              }}
            </Tabs>
          </div>
        )}
      </Show>
      <div class="footer-note">{t("footPlayground")}</div>
    </>
  );
}
