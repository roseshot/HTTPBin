<script lang="ts">
import { Clock3, Code2, Send, ShieldCheck } from "@lucide/svelte";
import TabList from "../../components/ui/TabList.svelte";
import { useI18n } from "../../i18n/context.svelte";
import type { Result, ResponseTab } from "./types";
import { jsonCellText, parseJsonTable } from "./json-table";
let {result,responseTab=$bindable()}:{result:Result|null;responseTab:ResponseTab}=$props();
const {t,formatNumber}=useI18n();
let jsonView=$state<"table"|"raw">("table");
function contentKind(contentType:string){if(contentType.includes("json"))return "JSON";if(contentType.startsWith("image/"))return "IMAGE";if(contentType.includes("text/")||contentType.includes("xml"))return "TEXT";return "BINARY";}
const table=$derived(result && contentKind(result.contentType)==="JSON" && result.text ? parseJsonTable(result.text):null);
const tabs=$derived([{value:"body",label:t("body")},{value:"headers",label:t("headers"),count:result?.headers.length??0},{value:"timeline",label:t("timeline"),count:result?.chunks??0}] satisfies {value:ResponseTab;label:string;count?:number}[]);
</script>
<div class="response-summary"><div class="caption" style="margin:0"><Code2 size={14}/> {t("response")}</div>
{#if result}<div class="response-meta"><span class={"response-code"+(result.status>=400||result.status===0?" bad":"")}>{result.status||"Opaque"}</span><span><Clock3 size={12}/>{result.elapsed} ms</span><span>{formatNumber(result.bytes)} B</span></div>{/if}</div>
{#if result}
<div class="response-tabs">
  <TabList value={responseTab} options={tabs} onChange={value=>{responseTab=value;}} label={t("response")}/>
  <div class="tab-panel" role="tabpanel" aria-label={t(responseTab)} tabindex="0">
  {#if responseTab==="body"}
    <div class="response-body-toolbar"><div class="editor-label">{t("format")}: <strong>{contentKind(result.contentType)}</strong> · {result.contentType}</div>
    {#if table}<fieldset class="json-view-switch" aria-label={t("format")}><button type="button" aria-pressed={jsonView==="table"} onclick={()=>{jsonView="table";}}>{t("table")}</button><button type="button" aria-pressed={jsonView==="raw"} onclick={()=>{jsonView="raw";}}>{t("raw")}</button></fieldset>{/if}</div>
    {#if result.unexpectedHtml}<div class="response-placeholder" aria-live="polite"><strong>{t("unexpectedHtmlTitle")}</strong><p>{t("unexpectedHtmlHelp")}</p></div>
    {:else if result.imageUrl}<img class="image-preview" src={result.imageUrl} alt={t("imagePreview")}/>
    {:else if contentKind(result.contentType)==="BINARY"}<div class="empty-note">{t("binaryReceived")} ({formatNumber(result.bytes)} B)</div>
    {:else if table&&jsonView==="table"}
      <div><div class="json-table-scroll"><table class="json-table" aria-label={t("response")+" JSON"}><thead><tr>
        {#each (table.kind==="object"?[t("key"),t("value")]:table.kind==="array"?["#",t("value")]:table.kind==="scalar"?[t("value")]:table.columns) as name}<th scope="col">{name}</th>{/each}
      </tr></thead><tbody>{#each table.rows as row}<tr>{#each row as value}<td><span class="json-cell">{jsonCellText(value)}</span></td>{/each}</tr>{/each}</tbody></table></div>
      {#if !table.rows.length}<p class="result-hint">{t("tableEmpty")}</p>{/if}{#if table.truncated}<p class="result-hint">{t("tablePreview")}</p>{/if}</div>
    {:else}<pre class="result-body">{result.text||t("emptyBody")}</pre>{/if}
    {#if result.warning}<p class="result-hint">{result.warning}</p>{/if}{#if result.redirected}<p class="result-hint">{t("finalUrl")}: {result.finalUrl}</p>{/if}
  {:else if responseTab==="headers"}
    <div class="doc-table">{#each result.headers as [key,value] (key)}<div class="doc-row"><code>{key}</code><span style="overflow-wrap:anywhere;color:var(--muted);font-size:11px;text-align:right">{value}</span></div>{:else}<div class="doc-row">{t("noHeaders")}</div>{/each}</div>
  {:else}<div class="timeline">{#each result.timeline as event}<div class="timeline-item"><strong>{event.time} ms</strong>{event.label}</div>{/each}</div>{/if}
  </div>
</div>
{:else}<div class="response-placeholder" style="margin-top:18px"><Send size={23}/><strong>{t("responsePlaceholder")}</strong><p>{t("responsePlaceholderHelp")}</p></div>{/if}
<div class="footer-note"><ShieldCheck size={14}/> {t("footPlayground")}</div>
