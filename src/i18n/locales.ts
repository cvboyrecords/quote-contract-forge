import type { LocaleCode } from "../domain/types";

export type TextDirection = "ltr" | "rtl";

export interface LocaleMeta {
  code: LocaleCode;
  nativeName: string;
  englishName: string;
  dir: TextDirection;
}

export const LOCALES: Record<LocaleCode, LocaleMeta> = {
  pt: { code: "pt", nativeName: "Portugues", englishName: "Portuguese", dir: "ltr" },
  en: { code: "en", nativeName: "English", englishName: "English", dir: "ltr" },
  fr: { code: "fr", nativeName: "Francais", englishName: "French", dir: "ltr" },
  kea: { code: "kea", nativeName: "Kabuverdianu", englishName: "Cabo Verdean Creole", dir: "ltr" },
  es: { code: "es", nativeName: "Espanol", englishName: "Spanish", dir: "ltr" },
  ar: { code: "ar", nativeName: "العربية", englishName: "Arabic", dir: "rtl" },
  zh: { code: "zh", nativeName: "中文", englishName: "Chinese", dir: "ltr" },
};

export const LOCALE_LIST: LocaleMeta[] = Object.values(LOCALES);

export function getDirection(locale: LocaleCode): TextDirection {
  return LOCALES[locale]?.dir ?? "ltr";
}
