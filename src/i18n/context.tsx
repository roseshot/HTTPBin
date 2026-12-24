import {
  createContext,
  createEffect,
  createMemo,
  createSignal,
  onSettled,
  useContext,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  DEFAULT_LOCALE,
  RTL_LOCALES,
  english,
  locales,
  resolveLocale,
  translate,
  type Locale,
  type MessageKey,
  type TranslationMap,
} from "./schema";
import { loadLocale } from "./index";

const storageKey = "httpbin-locale";
type I18nContext = {
  readonly locale: Locale;
  locales: typeof locales;
  setLocale: (locale: Locale) => void;
  t: (key: MessageKey) => string;
  formatNumber: (value: number) => string;
  href: (path: string) => string;
};
const I18n = createContext<I18nContext>();
function initialLocale(): Locale {
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(storageKey);
  } catch {
    /* Storage is optional. */
  }
  return resolveLocale(
    new URLSearchParams(location.search).get("lang"),
    stored,
    navigator.languages ?? [navigator.language],
  );
}
export function I18nProvider(props: { children?: JSX.Element }) {
  const [locale, setLocale] = createSignal<Locale>(initialLocale());
  const [loaded, setLoaded] = createSignal<{ locale: Locale; messages: TranslationMap }>({
    locale: DEFAULT_LOCALE,
    messages: english,
  });
  const messages = createMemo(() => (loaded().locale === locale() ? loaded().messages : english));
  const formatter = createMemo(() => new Intl.NumberFormat(locale()));
  createEffect(locale, (current) => {
    let active = true;
    document.documentElement.lang = current;
    document.documentElement.dir = RTL_LOCALES.includes(current) ? "rtl" : "ltr";
    void loadLocale(current).then((next) => {
      if (active) setLoaded({ locale: current, messages: next });
    });
    return () => {
      active = false;
    };
  });
  createEffect(messages, (current) => {
    document.title =
      translate(location.pathname === "/standards" ? "rfcTitle" : "playground", current) +
      " · HTTPBin Workers";
  });
  onSettled(() => {
    const storage = (event: StorageEvent) => {
      if (event.key !== storageKey) return;
      const known = locales.find((item) => item.code === event.newValue);
      if (known) setLocale(known.code);
    };
    window.addEventListener("storage", storage);
    return () => window.removeEventListener("storage", storage);
  });
  const value: I18nContext = {
    get locale() {
      return locale();
    },
    locales,
    setLocale(next) {
      setLocale(next);
      try {
        localStorage.setItem(storageKey, next);
      } catch {
        /* Storage is optional. */
      }
      const url = new URL(location.href);
      url.searchParams.set("lang", next);
      history.replaceState(history.state, "", url.pathname + url.search + url.hash);
    },
    t: (key) => translate(key, messages()),
    formatNumber: (value) => formatter().format(value),
    href(path) {
      const url = new URL(path, location.origin);
      url.searchParams.set("lang", locale());
      return url.pathname + url.search + url.hash;
    },
  };
  return <I18n value={value}>{props.children}</I18n>;
}
export const getI18n = () => useContext(I18n);
