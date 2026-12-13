<script lang="ts">
import { Clock3, Code2, Send, ShieldCheck } from "@lucide/svelte";
import TabList from "../../components/ui/TabList.svelte";
import { getI18n } from "../../i18n/context.svelte";
import type { Result, ResponseTab } from "./types";
import { jsonCellText, parseJsonTable } from "./json-table";
let {result,responseTab=$bindable(),loading=false}:{result:Result|null;responseTab:ResponseTab;loading?:boolean}=$props();
const {t,formatNumber}=getI18n();
let jsonView=$state<"table"|"raw">("table");
function contentKind(contentType:string){if(contentType.includes("json"))return "JSON";if(contentType.startsWith("image/"))return "IMAGE";if(contentType.includes("text/")||contentType.includes("xml"))return "TEXT";return "BINARY";}
const table=$derived(!loading && result && contentKind(result.contentType)==="JSON" && result.text ? parseJsonTable(result.text):null);
const tabs=$derived([{value:"body",label:t("body")},{value:"headers",label:t("headers"),count:result?.headers.length??0},{value:"timeline",label:t("timeline"),count:result?.chunks??0}] satisfies {value:ResponseTab;label:string;count?:number}[]);
</script>
<div class="response-summary"><div class="caption" style="margin:0"><Code2 size={14}/> {t("response")}</div>
{#if result}<div class="response-meta"><span class={"response-code"+(result.status>=400||result.status===0?" bad":"")}>{result.status||"Opaque"}</span><span><Clock3 size={12}/>{result.elapsed} ms</span><span>{formatNumber(result.bytes)} B</span></div>{/if}</div>
{#if result}
<div class="response-tabs">
  <TabList value={responseTab} options={tabs} onChange={value=>{responseTab=value;}} label={t("response")}>
  {#snippet panel(tab)}
  {#if tab==="body"}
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
  {:else if tab==="headers"}
    <div class="doc-table">{#each result.headers as [key,value] (key)}<div class="doc-row"><code>{key}</code><span class="header-value">{value}</span></div>{:else}<div class="doc-row">{t("noHeaders")}</div>{/each}</div>
  {:else}<div class="timeline">{#each result.timeline as event}<div class="timeline-item"><strong>{event.time} ms</strong>{event.label}</div>{/each}</div>{/if}
  {/snippet}
  </TabList>
</div>
{:else}<div class="response-placeholder" style="margin-top:18px"><Send size={23}/><strong>{t("responsePlaceholder")}</strong><p>{t("responsePlaceholderHelp")}</p></div>{/if}
<div class="footer-note"><ShieldCheck size={14}/> {t("footPlayground")}</div>

<style>
.response-summary { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 9px; }
.response-meta { display: flex; align-items: center; gap: 13px; font-size: 12px; color: var(--muted); flex-wrap: wrap; }
.response-meta span { display: inline-flex; align-items: center; gap: 5px; }
.response-code { color: var(--success) !important; font-weight: 800; font-family: var(--mono); }
.response-code.bad { color: var(--danger) !important; }
.response-body-toolbar { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 9px; margin-bottom: 9px; }
.response-body-toolbar :global(.editor-label) { margin: 0; overflow-wrap: anywhere; }
.json-view-switch { display: inline-flex; flex: 0 0 auto; gap: 2px; margin: 0; min-width: 0; padding: 3px; border: 1px solid var(--border); border-radius: 8px; background: var(--panel-2); }
.json-view-switch button { border: 0; border-radius: 5px; padding: 5px 9px; background: transparent; color: var(--muted); font-size: 12px; font-weight: 650; cursor: pointer; }
.json-view-switch button:hover { color: var(--text); background: var(--panel-3); }
.json-view-switch button[aria-pressed="true"] { background: var(--bg); color: var(--accent); box-shadow: 0 1px 3px #0002; }
.json-view-switch button:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.json-table-scroll { width: 100%; overflow-x: auto; max-height: 400px; overflow-y: auto; border: 1px solid var(--border); border-radius: 8px; background: var(--bg); }
.json-table { width: 100%; border-collapse: separate; border-spacing: 0; text-align: start; font-size: 12px; }
.json-table th { position: sticky; top: 0; z-index: 1; padding: 9px 12px; border-bottom: 1px solid var(--border); background: var(--panel-2); color: var(--muted); font-weight: 750; text-align: start; white-space: nowrap; }
.json-table td { max-width: 320px; min-width: 90px; padding: 10px 12px; border-top: 1px solid var(--border-light); vertical-align: top; }
.json-table tbody tr:first-child td { border-top: 0; }
.json-table th + th, .json-table td + td { border-inline-start: 1px solid var(--border-light); }
.json-table tbody tr:hover { background: var(--panel-2); }
.json-cell { display: block; max-height: 150px; overflow: auto; white-space: pre-wrap; overflow-wrap: anywhere; font-family: var(--mono); line-height: 1.6; color: var(--text); }
.result-body { margin: 0; font-family: var(--mono); font-size: 12px; color: var(--text); line-height: 1.75; overflow: auto; max-height: 400px; white-space: pre-wrap; overflow-wrap: anywhere; padding: 14px; background: var(--bg); border: 1px solid var(--border); border-radius: 8px; }
.response-placeholder { padding: 35px 15px; text-align: center; border: 1px dashed var(--border); border-radius: 9px; color: var(--subtle); }
.response-placeholder :global(svg) { margin: 0 auto 10px; opacity: .5; }
.response-placeholder strong { display: block; color: var(--muted); margin-bottom: 5px; font-size: 12px; }
.response-placeholder p { margin: 0; font-size: 12px; }
.image-preview { max-width: 100%; max-height: 250px; background: repeating-conic-gradient(#9993 0 25%, transparent 0 50%) 50% / 16px 16px; border-radius: 8px; border: 1px solid var(--border); }
.timeline { display: flex; gap: 9px; flex-direction: column; }
.timeline-item { border-inline-start: 2px solid var(--accent); padding-block: 4px 8px; padding-inline-start: 12px; color: var(--muted); }
.timeline-item strong { color: var(--text); margin-inline-end: 9px; }
.response-tabs { margin-top: 23px; }
.response-code { direction: ltr; padding: 2px 8px; border-radius: 5px; background: var(--success-soft); }
.response-code.bad { background: var(--danger-soft); }
.result-body, .json-cell { direction: ltr; }
.header-value { overflow-wrap: anywhere; color: var(--muted); font-size: 12px; text-align: end; }
.response-placeholder { background: var(--bg); }
</style>
