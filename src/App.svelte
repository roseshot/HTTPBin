<script lang="ts">
  import { Activity, ChevronDown, ChevronRight, FileJson2, Info, Languages, Layers3, Moon, Search, ShieldCheck, Sun, Terminal, Zap } from "@lucide/svelte";
  import { endpoints, groups, type Endpoint, type Method } from "../shared/endpoints";
  import Dropdown from "./components/ui/Dropdown.svelte";
  import RequestEditor from "./features/playground/RequestEditor.svelte";
  import RequestActions from "./features/playground/RequestActions.svelte";
  import ResponseViewer from "./features/playground/ResponseViewer.svelte";
  import { useRequest } from "./features/playground/useRequest.svelte";
  import { endpointRequestDefaults } from "./features/playground/request-defaults";
  import { pair, type BodyMode, type Pair, type RequestTab, type ResponseTab, type AuthType } from "./features/playground/types";
  import { provideI18n } from "./i18n/context.svelte";
  import type { MessageKey } from "./i18n/schema";
  import StandardsPage from "./StandardsPage.svelte";

  declare const __HTTPBIN_GIT_VERSION__: string;
  const gitVersion = typeof __HTTPBIN_GIT_VERSION__ !== "undefined" ? __HTTPBIN_GIT_VERSION__ : "dev";
  type Theme = "dark" | "light";
  const groupKeys: Record<Endpoint["group"], { title: MessageKey; description: MessageKey }> = {
  "HTTP Methods": { title: "groupMethods", description: "descriptionMethods" },
  "Request Inspection": { title: "groupInspection", description: "descriptionInspection" },
  Authentication: { title: "groupAuthentication", description: "descriptionAuthentication" },
  "Status Codes": { title: "groupStatus", description: "descriptionStatus" },
  Redirects: { title: "groupRedirects", description: "descriptionRedirects" },
  Cookies: { title: "groupCookies", description: "descriptionCookies" },
  "Response Formats": { title: "groupFormats", description: "descriptionFormats" },
  "Dynamic Data": { title: "groupData", description: "descriptionData" },
  Streaming: { title: "groupStreaming", description: "descriptionStreaming" },
  Caching: { title: "groupCaching", description: "descriptionCaching" },
  Images: { title: "groupImages", description: "descriptionImages" },
  Utilities: { title: "groupUtilities", description: "descriptionUtilities" },
};

const THEME_KEY = "httpbin-theme";
const SYSTEM_DARK_QUERY = "(prefers-color-scheme: dark)";

function savedTheme(): Theme | null {
  try {
    const value = localStorage.getItem(THEME_KEY);
    return value === "dark" || value === "light" ? value : null;
  } catch {
    return null;
  }
}


  const i18n = provideI18n();
  const { t, href, formatNumber } = i18n;
  const groupTitle = (group: Endpoint["group"]) => t(groupKeys[group].title);
  const endpointTitle = (endpoint: Endpoint) => i18n.locale === "en" ? endpoint.summary : groupTitle(endpoint.group) + " · " + endpoint.path;
  const endpointDescription = (endpoint: Endpoint) => i18n.locale === "en" ? endpoint.description : t(groupKeys[endpoint.group].description);
  const initial = endpoints.find(endpoint => endpoint.path === new URLSearchParams(location.search).get("endpoint")) ?? endpoints[0]!;
  const defaults = endpointRequestDefaults(initial);
  let selected = $state.raw(initial);
  let search = $state("");
  let closedGroups = $state<string[]>([]);
  let themeOverride = $state<Theme | null>(savedTheme());
  let systemTheme = $state<Theme>(window.matchMedia(SYSTEM_DARK_QUERY).matches ? "dark" : "light");
  const theme = $derived(themeOverride ?? systemTheme);
  let path = $state(defaults.path);
  let method = $state<Method>(defaults.method);
  let requestTab = $state<RequestTab>("params");
  let responseTab = $state<ResponseTab>("body");
  let bodyMode = $state<BodyMode>(defaults.bodyMode);
  let body = $state(defaults.body);
  let params = $state<Pair[]>(defaults.params.map(({key,value}) => pair(key,value)));
  let headers = $state<Pair[]>(defaults.headers.map(({key,value}) => pair(key,value)));
  let formRows = $state<Pair[]>([pair()]);
  let authType = $state<AuthType>(defaults.authType);
  let username = $state(defaults.username);
  let password = $state(defaults.password);
  let token = $state(defaults.token);
  let followRedirect = $state(true);
  let searchRef = $state<HTMLInputElement>();
  const request = useRequest(() => ({path,method,params,headers,authType,username,password,token,bodyMode,body,formRows,followRedirect,onResponseStart: () => {responseTab = "body";}}));

  $effect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#0b101a" : "#f4f7fb");
  });
  $effect(() => {
    const media = window.matchMedia(SYSTEM_DARK_QUERY);
    const change = (event: MediaQueryListEvent) => {systemTheme = event.matches ? "dark" : "light";};
    const storage = (event: StorageEvent) => {if (event.key === THEME_KEY || event.key === null) themeOverride = savedTheme();};
    const keydown = (event: KeyboardEvent) => {if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {event.preventDefault(); searchRef?.focus();}};
    media.addEventListener("change",change);
    window.addEventListener("storage",storage);
    window.addEventListener("keydown",keydown);
    return () => {media.removeEventListener("change",change); window.removeEventListener("storage",storage); window.removeEventListener("keydown",keydown);};
  });
  function toggleTheme() {
    themeOverride = theme === "dark" ? "light" : "dark";
    try {localStorage.setItem(THEME_KEY,themeOverride);} catch { /* Optional storage. */ }
  }
  function selectEndpoint(endpoint: Endpoint) {
    const sample = endpointRequestDefaults(endpoint);
    request.resetRequest();
    selected = endpoint; path = sample.path; method = sample.method;
    params = sample.params.map(({key,value}) => pair(key,value));
    headers = sample.headers.map(({key,value}) => pair(key,value));
    bodyMode = sample.bodyMode; body = sample.body; formRows = [pair()];
    authType = sample.authType; username = sample.username; password = sample.password; token = sample.token;
    const url = new URL(location.href); url.searchParams.set("endpoint",endpoint.path);
    history.replaceState(history.state,"",url.pathname+url.search+url.hash);
  }
  const filteredGroups = $derived(groups.map(group => ({
    group, items: endpoints.filter(endpoint => endpoint.group === group &&
      [endpoint.path,endpoint.summary,endpointTitle(endpoint),endpoint.group,groupTitle(endpoint.group)].some(value => value.toLowerCase().includes(search.toLowerCase())))
  })).filter(group => group.items.length > 0));
  const showStandards = location.pathname === "/standards";
</script>
{#snippet methodBadge(value: Method)}<span class={"method method-" + value}>{value}</span>{/snippet}
<div class={"shell" + (showStandards ? " standards-shell" : "")}>
  <header class="topbar">
    <a class="brand" href="/" aria-label="HTTPBin home"><span class="brand-icon"><Terminal size={20} strokeWidth={2.4}/></span><div>http<span>bin</span><span class="git-version" title={"Git version: "+gitVersion}>{gitVersion}</span></div><span class="product-label">Runs on Cloudflare Workers</span></a>
    <nav class="topbar-right" aria-label="Site navigation">
      <a class="top-link" href={href("/docs")}><Layers3 size={15}/><span>{t("apiExplorer")}</span></a>
      <a class="top-link" href="/openapi.json" target="_blank" rel="noreferrer"><FileJson2 size={15}/><span>OpenAPI</span></a>
      <a class="top-link" href={href("/standards")} aria-label={t("rfcTitle")} aria-current={showStandards ? "page" : undefined}><ShieldCheck size={15}/><span>{t("standards")}</span></a>
      <div class="language-picker"><Languages size={15} aria-hidden="true"/><Dropdown ariaLabel={t("language")} value={i18n.locale} onChange={i18n.setLocale} options={i18n.locales.map(({code,name}) => ({value:code,label:name}))} variant="language"/></div>
      <span class="top-divider"></span>
      <button class="icon-button" aria-label={theme === "dark" ? t("themeLight") : t("themeDark")} onclick={toggleTheme}>{#if theme === "dark"}<Sun size={17}/>{:else}<Moon size={17}/>{/if}</button>
    </nav>
  </header>
  {#if showStandards}<StandardsPage/>{:else}
  <main class="workspace">
    <aside class="sidebar" aria-label="Endpoint navigation">
      <div class="sidebar-heading"><strong>{t("endpoints")}</strong><span class="counter">{formatNumber(endpoints.length)}</span></div>
      <div class="search-box"><Search size={15}/><input bind:this={searchRef} aria-label={t("search")} placeholder={t("search")} bind:value={search}/><span class="shortcut">⌘K</span></div>
      {#each filteredGroups as {group,items} (group)}
        {@const collapsed = !search && closedGroups.includes(group)}
        <div class="nav-section">
          <button class="nav-heading" aria-expanded={!collapsed} onclick={() => {closedGroups = closedGroups.includes(group) ? closedGroups.filter(name => name !== group) : [...closedGroups,group];}}>
            <span>{groupTitle(group)}</span><span class="counter">{items.length}</span>{#if collapsed}<ChevronRight size={13}/>{:else}<ChevronDown size={13}/>{/if}
          </button>
          {#if !collapsed}{#each items as endpoint (endpoint.method + endpoint.path)}
            <button class={"nav-item"+(selected === endpoint ? " active" : "")} onclick={() => selectEndpoint(endpoint)} title={endpointTitle(endpoint)}>{@render methodBadge(endpoint.method)}<span class="nav-path">{endpoint.path}</span></button>
          {/each}{/if}
        </div>
      {:else}<p class="result-hint">{t("noMatch")}</p>{/each}
    </aside>
    <article class="docs">
      <div class="breadcrumb"><span>HTTPBin</span><ChevronRight size={13}/><span>{groupTitle(selected.group)}</span><ChevronRight size={13}/><strong>{selected.path}</strong></div>
      <div class="eyebrow"><Zap size={13}/> {t("reference")}</div>
      <h1>{endpointTitle(selected)}</h1><p class="docs-intro">{endpointDescription(selected)}</p>
      <div class="endpoint-heading">{@render methodBadge(selected.method)}<code class="path-code">{selected.path}</code></div>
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
    <section class="playground" aria-label="HTTP Playground">
      <div class="playground-header"><div class="panel-title"><Activity size={17} style="color: var(--blue)"/> {t("playground")}</div><span class="live-pill"><span class="live-dot"></span> {t("live")}</span></div>
      <div class="playground-scroller">
        <RequestEditor bind:method bind:path bind:requestTab bind:params bind:headers bind:bodyMode bind:body bind:formRows bind:authType bind:username bind:password bind:token/>
        <RequestActions {method} sentRequest={request.sentRequest} result={request.result} makeRequest={request.makeRequest} bind:followRedirect loading={request.loading} onSend={request.sendRequest} onCancel={request.cancelRequest} errorMessage={request.errorMessage} onError={request.setErrorMessage}/>
        <hr class="section-divider"/>
        <ResponseViewer result={request.result} bind:responseTab/>
      </div>
    </section>
  </main>
  {/if}
</div>
