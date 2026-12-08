import { LOCALE_COOKIE, localeFromPreference, type LanguagePreference } from "./config";

const ONE_YEAR = 60 * 60 * 24 * 365;

function readLocaleCookie(): string | null {
  const match = document.cookie.split("; ").find((c) => c.startsWith(`${LOCALE_COOKIE}=`));
  return match ? decodeURIComponent(match.slice(LOCALE_COOKIE.length + 1)) : null;
}

/**
 * Deixa o cookie de idioma igual à escolha da conta: grava o idioma escolhido ou apaga o cookie
 * com "Padrão (do sistema)". Devolve true se mudou, ou seja, se a tela precisa ser montada de novo.
 * Fica depois de sair da conta: a tela de entrar continua no último idioma escolhido no aparelho.
 */
export function syncLocaleCookie(preference: LanguagePreference): boolean {
  // `?? null`: se a API ainda não manda o idioma, vale o do dispositivo, sem recarregar a tela.
  const wanted = localeFromPreference(preference) ?? null;
  if (readLocaleCookie() === wanted) return false;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = wanted
    ? `${LOCALE_COOKIE}=${wanted}; Path=/; Max-Age=${ONE_YEAR}; SameSite=Lax${secure}`
    : `${LOCALE_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
  return true;
}
