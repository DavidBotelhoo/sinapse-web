import { Crown } from "lucide-react";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { PaymentNotice } from "./PaymentNotice";
import { useTranslations } from "next-intl";

/**
 * Conta só leitura (sem assinatura ativa): estudar e importar mostram este aviso, no estilo do
 * aviso de pagamento (tela 27), e levam para a aba Assinatura.
 */
export function SubscriptionNotice({ what = "all" }: { what?: "study" | "import" | "create" | "all" }) {
  const t = useTranslations("billing");
  return (
    <PaymentNotice
      role="alert"
      icon={<Crown strokeWidth={1.75} />}
      title={t("inactiveTitle")}
      action={
        <ButtonLink href="/perfil/assinatura" variant="secondary" size="sm" className="max-sm:w-full">
          {t("seePlans")}
        </ButtonLink>
      }
    >
      {t("inactiveBody", { what })}
    </PaymentNotice>
  );
}
