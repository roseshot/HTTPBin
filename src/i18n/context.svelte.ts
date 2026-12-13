import { createContext, onMount } from "svelte";
import { DEFAULT_LOCALE, RTL_LOCALES, english, locales, resolveLocale, translate, type Locale, type MessageKey, type TranslationMap } from "./schema";
import { loadLocale } from "./index";

const storageKey = "httpbin-locale";
const [readContext, writeContext] = createContext<I18nContext>();

type I18nContext = { readonly locale: Locale; locales: typeof locales; setLocale: (locale: Locale) => void; t: (key: MessageKey) => string; formatNumber: (value: number) => string; href: (path: string) => string; };
function initialLocale(): Locale {
  let stored: string | null = null;
  try { stored = localStorage.getItem(storageKey); } catch { /* Optional storage. */ }
  return resolveLocale(new URLSearchParams(location.search).get("lang"), stored, navigator.languages ?? [navigator.language]);
}

export function provideI18n() {
  let locale = $state<Locale>(initialLocale());
  let loaded = $state.raw<{locale: Locale; messages: TranslationMap}>({locale: DEFAULT_LOCALE, messages: english});
  const messages = $derived(loaded.locale === locale ? loaded.messages : english);
  $effect(() => {
    const current = locale;
    let active = true;
    document.documentElement.lang = current;
    document.documentElement.dir = RTL_LOCALES.includes(current) ? "rtl" : "ltr";
    void loadLocale(current).then(next => { if (active) loaded = {locale: current, messages: next}; });
    return () => { active = false; };
  });
  $effect(() => {
    document.title = translate(location.pathname === "/standards" ? "rfcTitle" : "playground", messages) + " · HTTPBin Workers";
  });
  onMount(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== storageKey) return;
      const known = locales.find(({ code }) => code === event.newValue);
      if (known) locale = known.code;
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  });
  const formatter = $derived(new Intl.NumberFormat(locale));
  const value: I18nContext = {
    get locale() { return locale; },
    locales,
    setLocale(next: Locale) {
      locale = next;
      try { localStorage.setItem(storageKey, next); } catch { /* Optional storage. */ }
      const current = new URL(location.href);
      current.searchParams.set("lang", next);
      history.replaceState(history.state, "", current.pathname + current.search + current.hash);
    },
    t: (key: MessageKey) => translate(key, messages),
    formatNumber: (value: number) => formatter.format(value),
    href(path: string) {
      const url = new URL(path, location.origin);
      url.searchParams.set("lang", locale);
      return url.pathname + url.search + url.hash;
    }
  };
  writeContext(value);
  return value;
}
export function getI18n(): I18nContext {
  return readContext();
}
