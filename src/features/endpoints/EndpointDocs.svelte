<script lang="ts">
  import { ChevronRight, Info, ShieldCheck, Zap } from "@lucide/svelte";
  import type { Endpoint } from "../../../shared/endpoints";
  import { getI18n } from "../../i18n/context.svelte";
  import { endpointLabels } from "./labels";

  let { selected }: { selected: Endpoint } = $props();
  const i18n = getI18n();
  const { t, href } = i18n;
  const { groupTitle, endpointTitle, endpointDescription } = endpointLabels(i18n);
</script>
<article class="docs">
      <div class="breadcrumb"><span>HTTPBin</span><ChevronRight size={13}/><span>{groupTitle(selected.group)}</span><ChevronRight size={13}/><strong>{selected.path}</strong></div>
      <div class="eyebrow"><Zap size={13}/> {t("reference")}</div>
      <h1>{endpointTitle(selected)}</h1><p class="docs-intro">{endpointDescription(selected)}</p>
      <div class="endpoint-heading"><span class={"method method-" + selected.method}>{selected.method}</span><code class="path-code">{selected.path}</code></div>
      <div class="section">
        <h2 class="section-title">{t("parameters")}</h2><p class="section-subtitle">{t("parametersHelp")}</p>
        {#if selected.parameters?.length}
          <div class="doc-table">{#each selected.parameters as parameter (parameter.in + parameter.name)}
            <div class="doc-row"><div><div><code>{parameter.name}</code><span class="mini-badge">{parameter.in}</span>{#if parameter.required}<span class="mini-badge required">{t("required")}</span>{/if}</div><p lang="en">{parameter.description}</p>{#if parameter.example}<code class="code-example">{t("example")}: {parameter.example}</code>{/if}</div><span class="mini-badge">string</span></div>
          {/each}</div>
        {:else}<div class="empty-note">{t("noParams")}</div>{/if}
      </div>
      <div class="section"><h2 class="section-title">{t("requestBody")}</h2><p class="section-subtitle">{t("requestBodyHelp")}</p>
        {#if ["/post","/put","/patch","/anything"].includes(selected.path)}
          <div class="code-card"><div class="code-card-top"><span>{t("requestBody")} · application/json</span><span>{t("example")}</span></div><pre>{JSON.stringify({hello:"world",source:"httpbin"},null,2)}</pre></div>
        {:else}<div class="empty-note">{t("noRequestBody")}</div>{/if}
      </div>
      <div class="section"><h2 class="section-title">{t("responses")}</h2><div class="doc-table">
        <div class="doc-row"><div><code class="response-status">200</code><span class="mini-badge">{t("success")}</span><p>{t("successHelp")}</p></div><span class="mini-badge">HTTP</span></div>
        <div class="doc-row"><div><code>4xx / 5xx</code><p>{t("errorsHelp")}</p></div><span class="mini-badge">HTTP</span></div>
      </div></div>
      <div class="info-callout"><Info size={16}/><div><strong>{t("runtime")}</strong><br/>{t("runtimeHelp")} <a class="standards-inline-link" href={href("/standards")}>{t("rfcLink")} →</a></div></div>
      <div class="footer-note"><ShieldCheck size={14}/> {t("footDocs")}</div>
    </article>

<style>
.docs { overflow-y: auto; padding: 34px clamp(24px, 4vw, 64px) 70px; background: var(--bg); }
.breadcrumb { display: flex; align-items: center; gap: 9px; color: var(--subtle); font-size: 12px; margin-bottom: 26px; }
.breadcrumb strong { color: var(--muted); font-weight: 500; }
.docs h1 { font-size: clamp(27px, 2.3vw, 37px); font-weight: 780; letter-spacing: -.9px; line-height: 1.15; margin: 0 0 15px; }
.docs-intro { color: var(--muted); max-width: 580px; line-height: 1.8; font-size: 13px; }
.endpoint-heading { display: flex; gap: 9px; align-items: center; margin: 29px 0 20px; }
.path-code { font-family: var(--mono); font-size: 12px; color: var(--text); padding: 8px 11px; background: var(--panel-2); border: 1px solid var(--border); border-radius: 7px; overflow-wrap: anywhere; }
.section { margin-top: 36px; }
.section-title { font-weight: 720; font-size: 15px; letter-spacing: -.35px; margin: 0 0 14px; }
.section-subtitle { font-size: 12px; margin: -5px 0 15px; color: var(--muted); }
.code-card { border: 1px solid var(--border); border-radius: 10px; background: var(--panel); overflow: hidden; }
.code-card-top { display: flex; justify-content: space-between; align-items: center; padding: 10px 15px; border-bottom: 1px solid var(--border-light); color: var(--subtle); font-size: 12px; }
.code-card pre { margin: 0; padding: 17px; font-size: 12px; color: var(--text); overflow-x: auto; font-family: var(--mono); line-height: 1.85; }
.response-status { color: var(--success); font-weight: 700; }
.info-callout { display: flex; gap: 11px; padding: 14px; background: var(--accent-soft); border: 1px solid var(--accent-border); border-radius: 9px; color: var(--muted); line-height: 1.6; font-size: 12px; margin-top: 35px; }
.info-callout :global(svg) { color: var(--accent); flex: 0 0 auto; margin-top: 2px; }
.path-code, .code-card pre { direction: ltr; }
@media (max-width: 1350px) { .docs { padding: 28px 24px 60px; } }
@media (max-width: 1020px) { .docs { display: none; } }
</style>
