<script lang="ts">
  import { Globe2 } from "@lucide/svelte";
  import type { Method } from "../../../shared/endpoints";
  import Dropdown from "../../components/ui/Dropdown.svelte";
  import TabList from "../../components/ui/TabList.svelte";
  import KeyValueEditor from "./KeyValueEditor.svelte";
  import { getI18n } from "../../i18n/context.svelte";
  import type { AuthType, BodyMode, Pair, RequestTab } from "./types";
  interface Props {method:Method;path:string;requestTab:RequestTab;params:Pair[];headers:Pair[];bodyMode:BodyMode;body:string;formRows:Pair[];authType:AuthType;username:string;password:string;token:string}
  let {method=$bindable(),path=$bindable(),requestTab=$bindable(),params=$bindable(),headers=$bindable(),bodyMode=$bindable(),body=$bindable(),formRows=$bindable(),authType=$bindable(),username=$bindable(),password=$bindable(),token=$bindable()}:Props = $props();
  const {t} = getI18n();
  const methods = ["GET","HEAD","POST","PUT","PATCH","DELETE","OPTIONS","QUERY"] as const satisfies readonly Method[];
  const tabs = ["params","headers","body","auth"] as const satisfies readonly RequestTab[];
  const bodyModes = $derived([{value:"json",label:t("json")},{value:"text",label:t("plainText")},{value:"form",label:t("form")},{value:"multipart",label:t("multipart")},{value:"binary",label:t("binary")},{value:"none",label:t("noBody")}] satisfies {value:BodyMode;label:string}[]);
  const authModes = $derived([{value:"none",label:t("noAuth")},{value:"basic",label:t("basicAuth")},{value:"bearer",label:t("bearerToken")}] satisfies {value:AuthType;label:string}[]);
</script>
<div class="caption"><Globe2 size={14}/> {t("request")}</div>
<div class="request-bar"><Dropdown ariaLabel="HTTP method" value={method} onChange={value=>{method=value;}} options={methods.map(value=>({value,label:value}))} variant="method"/><input aria-label="Request path" bind:value={path} spellcheck={false}/></div>
<div class="help-text"><Globe2 size={12}/><code>{window.location.origin}</code><span>·</span><span>{t("sameOrigin")}</span></div>
<div class="request-tabs">
  <TabList value={requestTab} options={tabs.map(value=>({value,label:t(value)}))} onChange={value=>{requestTab=value;}} label={t("request")}>
  {#snippet panel(tab)}
  {#if tab==="params"}<KeyValueEditor bind:rows={params} noun={t("parameters")}/>
  {:else if tab==="headers"}<KeyValueEditor bind:rows={headers} noun={t("headers")}/>
  {:else if tab==="body"}
    <div class="editor-label">{t("contentType")}</div>
    <Dropdown ariaLabel="Request body mode" value={bodyMode} onChange={value=>{bodyMode=value;}} options={bodyModes}/>
    {#if bodyMode==="form"||bodyMode==="multipart"}<div style="margin-top:13px"><KeyValueEditor bind:rows={formRows} noun={t("value")}/></div>
    {:else if bodyMode!=="none"}<div class="label">{t("payload")}</div><textarea spellcheck={false} aria-label="Request body" class="editor" bind:value={body}></textarea>
    {:else}<p class="result-hint">{t("noBodyMessage")}</p>{/if}
    {#if method==="GET"||method==="HEAD"||method==="OPTIONS"}<p class="result-hint">{t("bodyGuard")}</p>{/if}
  {:else}
    <div class="editor-label">{t("authScheme")}</div>
    <Dropdown ariaLabel="Authorization type" value={authType} onChange={value=>{authType=value;}} options={authModes}/>
    {#if authType==="basic"}<label class="label" for="username">{t("username")}</label><input class="field" id="username" bind:value={username}/><label class="label" for="password">{t("password")}</label><input class="field" type="password" id="password" bind:value={password}/>{/if}
    {#if authType==="bearer"}<label class="label" for="token">{t("token")}</label><input class="field" type="password" id="token" bind:value={token}/>{/if}
    <p class="result-hint">{t("credentialsHint")}</p>
  {/if}
  {/snippet}
  </TabList>
</div>

<style>
.request-bar { display: flex; gap: 8px; padding: 6px; background: var(--bg); border: 1px solid var(--border); border-radius: 9px; }
.request-bar input { background: transparent; border: 0; color: var(--text); outline: 0; width: 100%; min-width: 0; font-family: var(--mono); font-size: 12px; }
.help-text { display: flex; flex-wrap: wrap; gap: 7px; align-items: center; color: var(--subtle); font-size: 12px; margin: 10px 1px 19px; }
.help-text code { color: var(--muted); font-size: 12px; }
.editor { background: var(--bg); border: 1px solid var(--border); border-radius: 8px; color: var(--text); width: 100%; padding: 13px 14px; resize: vertical; min-height: 125px; font-family: var(--mono); font-size: 12px; outline: none; line-height: 1.7; }
.editor:focus { border-color: var(--accent); }
.request-tabs { margin-top: 23px; }
.request-bar, .help-text code, .editor { direction: ltr; }
.request-bar { background: var(--bg); }
.request-bar:focus-within { border-color: var(--accent); }
</style>
