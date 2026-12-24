import { For, Show } from "solid-js";
import type { Endpoint } from "../../../shared/endpoints";
import { getI18n } from "../../i18n/context";
import { endpointLabels } from "./labels";

export default function EndpointDocs(props: { selected: Endpoint }) {
  const i18n = getI18n();
  const { t, href } = i18n;
  const { groupTitle, endpointTitle, endpointDescription } = endpointLabels(i18n);
  return (
    <article class="docs">
      <div class="breadcrumb">
        <span>HTTPBin</span>
        <span aria-hidden="true">›</span>
        <span>{groupTitle(props.selected.group)}</span>
        <span aria-hidden="true">›</span>
        <strong>{props.selected.path}</strong>
      </div>
      <div class="eyebrow">{t("reference")}</div>
      <h1>{endpointTitle(props.selected)}</h1>
      <p class="docs-intro">{endpointDescription(props.selected)}</p>
      <div class="endpoint-heading">
        <span class={"method method-" + props.selected.method}>{props.selected.method}</span>
        <code class="path-code">{props.selected.path}</code>
      </div>
      <section class="section">
        <h2 class="section-title">{t("parameters")}</h2>
        <p class="section-subtitle">{t("parametersHelp")}</p>
        <Show
          when={props.selected.parameters?.length}
          fallback={<div class="empty-note">{t("noParams")}</div>}
        >
          <div class="doc-table">
            <For each={props.selected.parameters}>
              {(parameter) => (
                <div class="doc-row">
                  <div>
                    <div>
                      <code>{parameter.name}</code>
                      <span class="mini-badge">{parameter.in}</span>
                      <Show when={parameter.required}>
                        <span class="mini-badge required">{t("required")}</span>
                      </Show>
                    </div>
                    <p lang="en">{parameter.description}</p>
                    <Show when={parameter.example}>
                      <code class="code-example">
                        {t("example")}: {parameter.example}
                      </code>
                    </Show>
                  </div>
                  <span class="mini-badge">string</span>
                </div>
              )}
            </For>
          </div>
        </Show>
      </section>
      <section class="section">
        <h2 class="section-title">{t("requestBody")}</h2>
        <p class="section-subtitle">{t("requestBodyHelp")}</p>
        <Show
          when={["POST", "PUT", "PATCH", "DELETE", "QUERY", "ANY"].includes(props.selected.method)}
          fallback={<div class="empty-note">{t("noRequestBody")}</div>}
        >
          <div class="code-card">
            <div class="code-card-top">
              <span>{t("requestBody")} · application/json</span>
              <span>{t("example")}</span>
            </div>
            <pre>{JSON.stringify({ hello: "world", source: "httpbin" }, null, 2)}</pre>
          </div>
        </Show>
      </section>
      <section class="section">
        <h2 class="section-title">{t("responses")}</h2>
        <div class="doc-table">
          <div class="doc-row">
            <div>
              <code class="response-status">2xx</code>
              <span class="mini-badge">{t("success")}</span>
              <p>{t("successHelp")}</p>
            </div>
            <span class="mini-badge">HTTP</span>
          </div>
          <div class="doc-row">
            <div>
              <code>4xx / 5xx</code>
              <p>{t("errorsHelp")}</p>
            </div>
            <span class="mini-badge">HTTP</span>
          </div>
        </div>
      </section>
      <div class="info-callout">
        <div>
          <strong>{t("runtime")}</strong>
          <br />
          {t("runtimeHelp")}{" "}
          <a class="standards-inline-link" href={href("/standards")}>
            {t("rfcLink")} →
          </a>
        </div>
      </div>
      <div class="footer-note">{t("footDocs")}</div>
    </article>
  );
}
