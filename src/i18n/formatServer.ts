import "server-only";

import { getLocale, getTranslations } from "next-intl/server";
import { createFormat, type Format } from "./format";

/** `useFormat()` para Server Components assíncronos. */
export async function getFormat(): Promise<Format> {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("format")]);
  return createFormat(locale, t);
}
