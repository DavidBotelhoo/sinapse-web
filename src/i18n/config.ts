import type { components } from "@/lib/api/schema";

/** Os idiomas das telas. O primeiro é o idioma em que os textos são escritos. */
export const locales = ["pt-BR", "es-AR", "en"] as const;
export type AppLocale = (typeof locales)[number];

/** Quando o idioma do dispositivo não é nenhum dos três. */
export const FALLBACK_LOCALE: AppLocale = "es-AR";

/**
 * Cookie do web (não da API) com o idioma escolhido na conta. Só existe quando a pessoa escolheu
 * um idioma; com "Padrão (do sistema)" ele some e vale o idioma do dispositivo.
 */
export const LOCALE_COOKIE = "sn_locale";

export type LanguagePreference = components["schemas"]["LanguagePreference"];

const BY_PREFERENCE: Record<Exclude<LanguagePreference, "SYSTEM">, AppLocale> = {
  PT_BR: "pt-BR",
  ES_AR: "es-AR",
  EN: "en",
};

/** O idioma que a escolha da conta fixa, ou null para "Padrão (do sistema)". */
export function localeFromPreference(preference: LanguagePreference): AppLocale | null {
  return preference === "SYSTEM" ? null : BY_PREFERENCE[preference];
}

export function isLocale(value: unknown): value is AppLocale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}

/**
 * O idioma do dispositivo, a partir do Accept-Language do navegador ("es-MX,es;q=0.9,en;q=0.8").
 * Vale a primeira língua da lista, pela preferência (q), que seja português, espanhol ou inglês, em
 * qualquer variante: es-MX vira es-AR, pt-PT vira pt-BR, en-GB vira en. Nenhuma delas: es-AR.
 */
export function negotiateLocale(acceptLanguage: string | null | undefined): AppLocale {
  if (!acceptLanguage) return FALLBACK_LOCALE;
  const ranked = acceptLanguage
    .split(",")
    .map((part, index) => {
      const [tag = "", ...params] = part.trim().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      const weight = q ? Number(q.slice(2)) : 1;
      return { tag: tag.trim().toLowerCase(), weight: Number.isFinite(weight) ? weight : 0, index };
    })
    .filter((entry) => entry.tag && entry.weight > 0)
    .sort((a, b) => b.weight - a.weight || a.index - b.index);

  for (const { tag } of ranked) {
    const language = tag.split("-")[0];
    if (language === "pt") return "pt-BR";
    if (language === "es") return "es-AR";
    if (language === "en") return "en";
  }
  return FALLBACK_LOCALE;
}

/**
 * Fuso para formatar datas enquanto não há o da conta (telas sem login). Servidor e navegador
 * precisam do mesmo, senão o HTML muda na hidratação.
 */
export const DEFAULT_TIME_ZONE: Record<AppLocale, string> = {
  "pt-BR": "America/Sao_Paulo",
  "es-AR": "America/Argentina/Buenos_Aires",
  en: "America/Sao_Paulo",
};
