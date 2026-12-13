import { getContext, setContext } from "svelte";
import { DEFAULT_LOCALE, RTL_LOCALES, english, locales, resolveLocale, translate, type Locale, type MessageKey, type TranslationMap } from "./schema";
import { loadLocale } from "./index";

const storageKey = "httpbin-locale";
const contextKey = Symbol("i18n");
function initialLocale(): Locale {
  let stored: string | null = null;
  try { stored = localStorage.getItem(storageKey); } catch { /* Optional storage. */ }
  return resolveLocale(new URLSearchParams(location.search).get("lang"), stored, navigator.languages ?? [navigator.language]);
}

export function provideI18n() {
  let locale = $state<Locale>(initialLocale());
  let loaded = $state<{locale: Locale; messages: TranslationMap}>({locale: DEFAULT_LOCALE, messages: english});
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
  $effect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== storageKey) return;
      const known = locales.find(({ code }) => code === event.newValue);
      if (known) locale = known.code;
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  });
  const value = {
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
    formatNumber: (value: number) => new Intl.NumberFormat(locale).format(value),
    href(path: string) {
      const url = new URL(path, location.origin);
      url.searchParams.set("lang", locale);
      return url.pathname + url.search + url.hash;
    }
  };
  setContext(contextKey, value);
  return value;
}
export function useI18n(): ReturnType<typeof provideI18n> {
  return getContext(contextKey);
}
