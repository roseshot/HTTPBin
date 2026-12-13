<script lang="ts">
  import { onMount } from "svelte";
  import { FileJson2, Languages, Layers3, Moon, ShieldCheck, Sun, Terminal } from "@lucide/svelte";
  import Dropdown from "./ui/Dropdown.svelte";
  import { getI18n } from "../i18n/context.svelte";

  let { showStandards }: { showStandards: boolean } = $props();
  declare const __HTTPBIN_GIT_VERSION__: string;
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
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#0b101a" : "#f4f7fb");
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
      <a class="top-link" href={href("/docs")}><Layers3 size={15}/><span>{t("apiExplorer")}</span></a>
      <a class="top-link" href="/openapi.json" target="_blank" rel="noreferrer"><FileJson2 size={15}/><span>OpenAPI</span></a>
      <a class="top-link" href={href("/standards")} aria-label={t("rfcTitle")} aria-current={showStandards ? "page" : undefined}><ShieldCheck size={15}/><span>{t("standards")}</span></a>
      <div class="language-picker"><Languages size={15} aria-hidden="true"/><Dropdown ariaLabel={t("language")} value={i18n.locale} onChange={i18n.setLocale} options={i18n.locales.map(({code,name}) => ({value:code,label:name}))} variant="language"/></div>
      <span class="top-divider"></span>
      <button class="icon-button" aria-label={theme === "dark" ? t("themeLight") : t("themeDark")} onclick={toggleTheme}>{#if theme === "dark"}<Sun size={17}/>{:else}<Moon size={17}/>{/if}</button>
    </nav>
  </header>
