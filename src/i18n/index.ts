import { english, type Locale, type TranslationMap } from "./schema";

const loaders: Record<Exclude<Locale, "en">, () => Promise<{ default: TranslationMap }>> = {
  "zh-CN": () => import("./locales/zh-CN"),
  "zh-TW": () => import("./locales/zh-TW"),
  es: () => import("./locales/es"),
  fr: () => import("./locales/fr"),
  de: () => import("./locales/de"),
  "pt-BR": () => import("./locales/pt-BR"),
  ja: () => import("./locales/ja"),
  ko: () => import("./locales/ko"),
  ru: () => import("./locales/ru"),
  ar: () => import("./locales/ar"),
  hi: () => import("./locales/hi"),
  it: () => import("./locales/it"),
  nl: () => import("./locales/nl"),
  tr: () => import("./locales/tr"),
  id: () => import("./locales/id"),
  vi: () => import("./locales/vi"),
  th: () => import("./locales/th"),
};

export async function loadLocale(locale: Locale): Promise<TranslationMap> {
  if (locale === "en") return english;
  try {
    return (await loaders[locale]()).default;
  } catch {
    return english;
  }
}
