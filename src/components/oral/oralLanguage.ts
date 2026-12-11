import type { AppLocale } from "@/i18n/config";
import type { OralLanguage } from "@/lib/api/oral";

/** Cada idioma no próprio idioma, como no Perfil. */
export const ORAL_LANGUAGES: { value: OralLanguage; label: string; locale: AppLocale }[] = [
  { value: "PT_BR", label: "Português", locale: "pt-BR" },
  { value: "ES_AR", label: "Español", locale: "es-AR" },
  { value: "EN", label: "English", locale: "en" },
];

export function oralLocale(language: OralLanguage): AppLocale {
  return ORAL_LANGUAGES.find((l) => l.value === language)?.locale ?? "pt-BR";
}

export function oralLanguage(locale: AppLocale): OralLanguage {
  return ORAL_LANGUAGES.find((l) => l.locale === locale)?.value ?? "PT_BR";
}

export function oralLanguageLabel(locale: AppLocale): string {
  return ORAL_LANGUAGES.find((l) => l.locale === locale)?.label ?? locale;
}
