import { isApiError } from "@/lib/api/base";
import { isSubscriptionRequired } from "@/components/billing/useAccessGate";
import type { Messages } from "@/i18n/messages";

/** O t("study") do next-intl. */
export type StudyT = (key: keyof Messages["study"]) => string;

/**
 * Mensagem curta para quando a API não monta a sessão. Sem assinatura ativa devolve null: quem
 * chama mostra o SubscriptionNotice no lugar.
 */
export function startSessionError(err: unknown, t: StudyT): string | null {
  if (isSubscriptionRequired(err)) return null;
  if (isApiError(err)) {
    if (err.status === 422) return t("errorNothing");
    if (err.status === 403) return t("errorNoAccess");
    if (err.status === 404) return t("errorGone");
  }
  return t("errorStart");
}
