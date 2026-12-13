// Windows.Media.Ocr reads one language at a time and Warframe prints item names in
// the client language, so the OCR language follows the game language setting.

import { getGameLocale } from "./gameLocale";

// Tags are the ones Windows names its OCR language packs by.
const OCR_TAGS: Readonly<Record<string, string>> = Object.freeze({
  en: "en",
  de: "de",
  es: "es",
  fr: "fr",
  it: "it",
  ja: "ja",
  ko: "ko",
  pl: "pl",
  pt: "pt-BR",
  ru: "ru",
  tc: "zh-Hant-TW",
  th: "th",
  tr: "tr",
  uk: "uk",
  zh: "zh-Hans-CN",
});

export const FALLBACK_OCR_LANGUAGE = "en";

/** BCP-47 tag of the Windows OCR pack that reads a game locale; English when unknown. */
export function ocrLanguageTag(locale: string): string {
  return OCR_TAGS[locale] ?? FALLBACK_OCR_LANGUAGE;
}

/** OCR language for the game language currently configured. */
export function getOcrLanguageTag(): string {
  return ocrLanguageTag(getGameLocale());
}
