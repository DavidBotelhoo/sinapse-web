import type { useRouter } from "next/navigation";
import { syncLocaleCookie } from "@/i18n/localeCookie";
import type { LanguagePreference } from "@/i18n/config";

/**
 * Depois de entrar ou criar a conta: aplica o idioma salvo na conta e segue para o destino. Se o
 * idioma mudou, a página carrega inteira: o layout raiz (com os textos e o <html lang>) não é
 * montado de novo numa navegação do próprio Next.
 */
export function goAfterSignIn(
  router: ReturnType<typeof useRouter>,
  destination: string,
  language: LanguagePreference | undefined,
) {
  if (language && syncLocaleCookie(language)) window.location.replace(destination);
  else router.replace(destination);
}
