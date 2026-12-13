<script lang="ts">
  import { onMount } from "svelte";
  import { FileJson2, Languages, Layers3, Moon, ShieldCheck, Sun, Terminal } from "@lucide/svelte";
  import Dropdown from "./ui/Dropdown.svelte";
  import { getI18n } from "../i18n/context.svelte";

  let { showStandards }: { showStandards: boolean } = $props();
  const gitVersion = typeof __HTTPBIN_GIT_VERSION__ !== "undefined" ? __HTTPBIN_GIT_VERSION__ : "dev";
  type Theme = "dark" | "light";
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
  const i18n = getI18n();
  const { t, href } = i18n;
  let themeOverride = $state<Theme | null>(savedTheme());
  let systemTheme = $state<Theme>(window.matchMedia(SYSTEM_DARK_QUERY).matches ? "dark" : "light");
  const theme = $derived(themeOverride ?? systemTheme);

  $effect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#141d20" : "#edf0eb");
  });

  onMount(() => {
    const media = window.matchMedia(SYSTEM_DARK_QUERY);
    const change = (event: MediaQueryListEvent) => { systemTheme = event.matches ? "dark" : "light"; };
    const storage = (event: StorageEvent) => { if (event.key === THEME_KEY || event.key === null) themeOverride = savedTheme(); };
    media.addEventListener("change", change);
    window.addEventListener("storage", storage);
    return () => { media.removeEventListener("change", change); window.removeEventListener("storage", storage); };
  });

  function toggleTheme() {
    themeOverride = theme === "dark" ? "light" : "dark";
    try { localStorage.setItem(THEME_KEY, themeOverride); } catch { /* Storage is optional. */ }
  }
</script>
<header class="topbar">
    <a class="brand" href="/" aria-label="HTTPBin home"><span class="brand-icon"><Terminal size={20} strokeWidth={2.4}/></span><div>http<span>bin</span><span class="git-version" title={"Git version: "+gitVersion}>{gitVersion}</span></div><span class="product-label">Runs on Cloudflare Workers</span></a>
    <nav class="topbar-right" aria-label="Site navigation">
      <a class="top-link" href={href("/docs")} aria-current={!showStandards ? "page" : undefined}><Layers3 size={15}/><span>{t("apiExplorer")}</span></a>
      <a class="top-link" href="/openapi.json" target="_blank" rel="noreferrer"><FileJson2 size={15}/><span>OpenAPI</span></a>
      <a class="top-link" href={href("/standards")} aria-label={t("rfcTitle")} aria-current={showStandards ? "page" : undefined}><ShieldCheck size={15}/><span>{t("standards")}</span></a>
      <div class="language-picker"><Languages size={15} aria-hidden="true"/><Dropdown ariaLabel={t("language")} value={i18n.locale} onChange={i18n.setLocale} options={i18n.locales.map(({code,name}) => ({value:code,label:name}))} variant="language"/></div>
      <span class="top-divider"></span>
      <button class="icon-button" aria-label={theme === "dark" ? t("themeLight") : t("themeDark")} onclick={toggleTheme}>{#if theme === "dark"}<Sun size={17}/>{:else}<Moon size={17}/>{/if}</button>
    </nav>
  </header>

<style>
.topbar { height: 68px; flex: 0 0 68px; display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 0 26px; background: var(--sidebar); border-bottom: 1px solid var(--border-light); }
.brand { display: flex; align-items: center; gap: 10px; font-size: 16px; letter-spacing: -.6px; font-weight: 750; }
.brand-icon { display: grid; place-items: center; width: 37px; height: 37px; border: 1px solid var(--accent-border); border-radius: 10px; color: var(--accent); background: var(--accent-soft); }
.brand > div > span:first-child { color: var(--accent); }
.brand .git-version { display: block; max-width: 120px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--muted); font: 500 10px/1.3 ui-monospace, SFMono-Regular, Consolas, monospace; letter-spacing: 0; }
.product-label { font-size: 12px; border: 1px solid var(--border); background: var(--panel-2); color: var(--muted); border-radius: 5px; padding: 2px 7px; letter-spacing: .4px; font-weight: 700; text-transform: uppercase; margin-inline-start: 8px; }
.topbar-right { display: flex; align-items: center; gap: 11px; }
.top-link { display: flex; align-items: center; gap: 7px; color: var(--muted); font-size: 12px; font-weight: 550; padding: 9px; border-radius: 7px; }
.top-link:hover { color: var(--text); background: var(--panel-3); }
.top-divider { width: 1px; height: 22px; background: var(--border); margin: 0 5px; }
.icon-button { display: grid; place-items: center; width: 34px; height: 34px; border: 1px solid transparent; border-radius: 8px; color: var(--muted); background: transparent; }
.icon-button:hover { background: var(--panel-3); border-color: var(--border); color: var(--text); }
.top-link[aria-current="page"] { color: var(--accent); background: var(--accent-soft); }
.language-picker { display: inline-flex; align-items: center; gap: 7px; color: var(--muted); border: 1px solid var(--border); border-radius: 8px; padding: 5px 8px; max-width: 185px; min-width: 0; }
.language-picker :global(.ui-dropdown-trigger--language) { max-width: 135px; }
.brand { direction: ltr; }
@media (max-width: 1020px) { .topbar { padding: 0 18px; } }
@media (max-width: 650px) {
  .topbar { gap: 7px; padding: 0 10px; }
  .topbar-right { gap: 5px; }
  .product-label, .top-divider, .top-link span { display: none; }
  .brand { font-size: 15px; gap: 6px; }
  .language-picker { max-width: 130px; padding: 5px; }
  .language-picker :global(.ui-dropdown-trigger--language) { max-width: 105px; font-size: 12px; }
  .language-picker > :global(svg) { display: none; }
  .top-link { padding: 7px 5px; }
}
</style>
