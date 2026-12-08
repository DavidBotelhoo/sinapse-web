import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { DEFAULT_TIME_ZONE, LOCALE_COOKIE, isLocale, negotiateLocale } from "./config";
import { loadMessages } from "./messages";

/**
 * O idioma de cada requisição: a escolha salva na conta (o cookie que o web grava ao entrar e ao
 * trocar no Perfil) e, sem ela, o idioma do dispositivo. Sem idioma na URL: as rotas são as mesmas.
 */
export default getRequestConfig(async () => {
  const chosen = (await cookies()).get(LOCALE_COOKIE)?.value;
  const locale = isLocale(chosen) ? chosen : negotiateLocale((await headers()).get("accept-language"));
  return {
    locale,
    messages: await loadMessages(locale),
    timeZone: DEFAULT_TIME_ZONE[locale],
  };
});
