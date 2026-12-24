import { createEffect, createMemo, createSignal, For, onSettled } from "solid-js";
import { getI18n } from "../i18n/context";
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
export default function SiteHeader(props: { showStandards: boolean }) {
  const i18n = getI18n();
  const { t, href } = i18n;
  const gitVersion =
    typeof __HTTPBIN_GIT_VERSION__ !== "undefined" ? __HTTPBIN_GIT_VERSION__ : "dev";
  const [override, setOverride] = createSignal(savedTheme());
  const [system, setSystem] = createSignal<Theme>(
    matchMedia(SYSTEM_DARK_QUERY).matches ? "dark" : "light",
  );
  const theme = createMemo(() => override() ?? system());
  createEffect(theme, (value) => {
    document.documentElement.dataset.theme = value;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", value === "dark" ? "#141d20" : "#edf0eb");
  });
  onSettled(() => {
    const media = matchMedia(SYSTEM_DARK_QUERY);
    const change = (event: MediaQueryListEvent) => setSystem(event.matches ? "dark" : "light");
    const storage = (event: StorageEvent) => {
      if (event.key === THEME_KEY || event.key === null) setOverride(savedTheme());
    };
    media.addEventListener("change", change);
    window.addEventListener("storage", storage);
    return () => {
      media.removeEventListener("change", change);
      window.removeEventListener("storage", storage);
    };
  });
  function toggleTheme() {
    const next = theme() === "dark" ? "light" : "dark";
    setOverride(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      /* Storage is optional. */
    }
  }
  return (
    <header class="topbar">
      <a class="brand" href={href("/")} aria-label="HTTPBin home">
        <span class="brand-icon" aria-hidden="true">
          ⌘
        </span>
        <div>
          http<span>bin</span>
          <span class="git-version" title={"Git version: " + gitVersion}>
            {gitVersion}
          </span>
        </div>
        <span class="product-label">Runs on Cloudflare Workers</span>
      </a>
      <nav class="topbar-right" aria-label="Site navigation">
        <a
          class="top-link"
          href={href("/docs")}
          aria-label={t("apiExplorer")}
          aria-current={!props.showStandards ? "page" : undefined}
        >
          ⌗ <span>{t("apiExplorer")}</span>
        </a>
        <a
          class="top-link"
          href="/openapi.json"
          target="_blank"
          rel="noreferrer"
          aria-label="OpenAPI"
        >
          ↗ <span>OpenAPI</span>
        </a>
        <a
          class="top-link"
          href={href("/standards")}
          aria-label={t("rfcTitle")}
          aria-current={props.showStandards ? "page" : undefined}
        >
          § <span>{t("standards")}</span>
        </a>
        <div class="language-picker">
          <select
            class="native-select"
            aria-label={t("language")}
            value={i18n.locale}
            onChange={(event) => {
              const next = i18n.locales.find((item) => item.code === event.currentTarget.value);
              if (next) i18n.setLocale(next.code);
            }}
          >
            <For each={i18n.locales}>
              {(item) => <option value={item.code}>{item.name}</option>}
            </For>
          </select>
        </div>
        <span class="top-divider" />
        <button
          type="button"
          class="icon-button"
          aria-label={theme() === "dark" ? t("themeLight") : t("themeDark")}
          onClick={toggleTheme}
        >
          {theme() === "dark" ? "☀" : "☾"}
        </button>
      </nav>
    </header>
  );
}
