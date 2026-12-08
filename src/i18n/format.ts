import { useLocale, useTranslations } from "next-intl";
import type { AppLocale } from "./config";
import type { Messages } from "./messages";

/** O t("format") do next-intl. */
export type FormatT = (key: keyof Messages["format"], values?: Record<string, string | number>) => string;

// Datas da API vêm como "AAAA-MM-DD" já no fuso de quem estuda: meio-dia em UTC evita virar o dia.
function at(day: string) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y!, m! - 1, d!, 12));
}

const DAY_MS = 86_400_000;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Dias entre duas datas "AAAA-MM-DD". */
export function daysBetween(from: string, to: string) {
  return Math.round((at(to).getTime() - at(from).getTime()) / DAY_MS);
}

/** Dia de calendário de um instante no fuso dado: "2026-11-20". */
export function dayIn(instant: Date, timeZone: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(
    instant,
  );
}

/**
 * Números, datas, plurais e dinheiro no idioma da tela. Use `useFormat()` em componentes e
 * `getFormat()` (formatServer.ts) em Server Components assíncronos.
 */
export function createFormat(locale: AppLocale, t: FormatT) {
  const utc = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { ...opts, timeZone: "UTC" });
  const rtf = () => new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const list = (items: ReadonlyArray<string>) =>
    new Intl.ListFormat(locale, { style: "long", type: "conjunction" }).format(items);
  const num = (n: number) => n.toLocaleString(locale);
  const ordinal = (y: number) => (locale === "en" ? String(y) : `${y}º`);

  function weekdayLong(day: string) {
    return cap(utc({ weekday: "long" }).format(at(day)).replace("-feira", ""));
  }

  function billingParts(iso: string, timeZone: string) {
    const get = (opts: Intl.DateTimeFormatOptions) =>
      new Intl.DateTimeFormat(locale, { ...opts, timeZone }).format(new Date(iso));
    return { day: get({ day: "numeric" }), month: get({ month: "short" }).replace(".", ""), year: get({ year: "numeric" }) };
  }

  return {
    locale,
    /** 1.284 (pt, es) · 1,284 (en) */
    num,
    /** 78% */
    percent: (n: number) => `${num(n)}%`,
    /** "84 cards", "1 card" */
    cards: (n: number) => t("cards", { count: n }),
    /** "dia" ou "dias", para usar depois de um número já escrito */
    daysUnit: (n: number) => t("days", { count: n }),
    /** "2º ano" · "Year 2" */
    year: (y: number) => t("year", { year: y }),
    /** "2º" · "2": o ano nos chips do filtro */
    yearShort: ordinal,
    /** [1, 2] → "1º e 2º ano" · "Years 1 and 2" */
    years(years: ReadonlyArray<number>) {
      const sorted = [...new Set(years)].sort((a, b) => a - b);
      if (sorted.length === 0) return "";
      if (sorted.length === 1) return t("year", { year: sorted[0]! });
      return t("years", { list: list(sorted.map(ordinal)) });
    },
    /** ["Farmacologia", "Fisiologia"] → "Farmacologia e Fisiologia" */
    list,
    /** "980", "1,1 mil", "3,4 mil" · "3.4K" */
    compact: (n: number) =>
      n < 1000 ? num(n) : new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(n),
    /** "3,4 mil salvaram", "1 salvou" */
    saves(n: number) {
      return t("saves", { count: n, saves: this.compact(n) });
    },
    /** "há 5 dias", "há 2 horas", "agora": quanto tempo faz. */
    relative(iso: string, now = Date.now()) {
      const then = new Date(iso).getTime();
      const r = rtf();
      if (Number.isNaN(then)) return r.format(0, "second");
      const minutes = Math.floor(Math.max(0, now - then) / 60_000);
      if (minutes < 1) return r.format(0, "second");
      if (minutes < 60) return r.format(-minutes, "minute");
      const hours = Math.floor(minutes / 60);
      if (hours < 24) return r.format(-hours, "hour");
      const days = Math.floor(hours / 24);
      if (days < 30) return r.format(-days, "day");
      const months = Math.floor(days / 30);
      if (months < 12) return r.format(-months, "month");
      return r.format(-Math.floor(months / 12), "year");
    },
    /** "há 2 horas", "ontem", "há 4 dias", comparando com o dia de hoje do usuário. */
    studied(iso: string, today: string, timeZone: string, now = Date.now()) {
      const when = new Date(iso);
      const r = rtf();
      const days = daysBetween(dayIn(when, timeZone), today);
      if (days >= 1) return r.format(-days, "day");
      const minutes = Math.floor((now - when.getTime()) / 60_000);
      if (minutes < 1) return r.format(0, "second");
      if (minutes < 60) return r.format(-minutes, "minute");
      return r.format(-Math.floor(minutes / 60), "hour");
    },
    /** "Seg", "Sáb" · "Lun" · "Mon" */
    weekdayShort: (day: string) => cap(utc({ weekday: "short" }).format(at(day)).replace(".", "")),
    /** "Segunda", "Domingo" */
    weekdayLong,
    /** "15" */
    dayOfMonth: (day: string) => String(Number(day.slice(8, 10))),
    /** "Domingo, 15 de novembro" · "Sunday, November 15" */
    longDate: (day: string) =>
      cap(utc({ weekday: "long", day: "numeric", month: "long" }).format(at(day)).replace("-feira", "")),
    /** "ontem", "12 de novembro": desde quando um deck está atrasado. */
    since(day: string, today: string) {
      if (daysBetween(day, today) === 1) return rtf().format(-1, "day");
      return utc({ day: "numeric", month: "long" }).format(at(day));
    },
    /** 2990 → "R$ 29,90". Os preços vêm sempre da API. */
    money: (cents: number) => new Intl.NumberFormat(locale, { style: "currency", currency: "BRL", currencyDisplay: "narrowSymbol" }).format(cents / 100),
    /** "15 dez 2026" · "Dec 15, 2026" */
    billingDate(iso: string, timeZone: string) {
      const p = billingParts(iso, timeZone);
      return locale === "en" ? `${p.month} ${p.day}, ${p.year}` : `${p.day} ${p.month} ${p.year}`;
    },
    /** "20 nov" · "Nov 20" */
    billingShortDate(iso: string, timeZone: string) {
      const p = billingParts(iso, timeZone);
      return locale === "en" ? `${p.month} ${p.day}` : `${p.day} ${p.month}`;
    },
    /** "Visa final 4417" → "cartão final 4417", como nas telas. */
    cardEnding(label: string | null) {
      if (!label) return null;
      const last4 = label.match(/(\d{4})\s*$/)?.[1];
      return last4 ? t("cardEnding", { last4 }) : label;
    },
  };
}

export type Format = ReturnType<typeof createFormat>;

/** Os formatos no idioma da tela (componentes de cliente e Server Components síncronos). */
export function useFormat(): Format {
  return createFormat(useLocale(), useTranslations("format"));
}
