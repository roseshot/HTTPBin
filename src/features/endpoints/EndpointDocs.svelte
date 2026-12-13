<script lang="ts">
  import { ChevronRight, Info, ShieldCheck, Zap } from "@lucide/svelte";
  import type { Endpoint } from "../../../shared/endpoints";
  import MethodBadge from "../../components/MethodBadge.svelte";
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
      <div class="endpoint-heading"><MethodBadge method={selected.method}/><code class="path-code">{selected.path}</code></div>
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
