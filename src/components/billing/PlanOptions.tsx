"use client";

import { Button } from "@/components/ui/Button";
import { PlanCard, PlansGrid } from "@/components/ui/PlanCard";
import { Tag } from "@/components/ui/Tag";
import type { PlanOption, Plans, Subscription, SubscriptionPlan } from "@/lib/api/billing";
import { useTranslations } from "next-intl";
import { useFormat } from "@/i18n/format";

const HIGHLIGHTS = ["highlight1", "highlight2", "highlight3", "highlight4", "highlight5"] as const;

/** Plano pago atual: ativa, com pagamento recusado (prazo correndo) ou cancelada com acesso. */
export function currentPaidPlan(sub: Subscription): SubscriptionPlan | null {
  if (!sub.plan || sub.lifetime) return null;
  return sub.status === "ACTIVE" || sub.status === "PAST_DUE" || sub.status === "CANCELED" ? sub.plan : null;
}

export type PlanOptionsProps = {
  plans: Plans;
  subscription: Subscription;
  timeZone: string;
  onCheckout: (plan: SubscriptionPlan) => void;
  onPortal: () => void;
  pending: SubscriptionPlan | "portal" | null;
};

/** Os dois planos com os preços de /billing/plans e as ações de cada situação (telas 26 a 28). */
export function PlanOptions({ plans, subscription: sub, timeZone, onCheckout, onPortal, pending }: PlanOptionsProps) {
  const t = useTranslations("billing");
  const f = useFormat();
  const highlights = HIGHLIGHTS.map((k) => t(k));
  const current = currentPaidPlan(sub);
  const pastDue = sub.status === "PAST_DUE";
  const canceled = sub.status === "CANCELED" || sub.cancelAtPeriodEnd;
  const card = f.cardEnding(sub.paymentMethodLabel);

  function priceParts(p: PlanOption) {
    const yearly = p.interval === "YEAR";
    return {
      priceLabel: f.money(p.priceCents),
      periodLabel: yearly ? t("perYear") : t("perMonth"),
      note: yearly ? t("yearlyNote", { price: f.money(p.monthlyEquivalentCents) }) : undefined,
      badge: p.freeMonths > 0 ? <Tag tone="brand">{t("freeMonths", { count: p.freeMonths })}</Tag> : undefined,
    };
  }

  return (
    <PlansGrid>
      {plans.plans.map((p) => {
        const isCurrent = p.plan === current;
        const parts = priceParts(p);

        if (isCurrent) {
          const until = sub.accessUntil ?? sub.currentPeriodEnd;
          const statusLine = canceled
            ? until
              ? t("canceledUntil", { date: f.billingDate(until, timeZone) })
              : t("canceledUntilEnd")
            : [sub.currentPeriodEnd ? t("renewsOn", { date: f.billingDate(sub.currentPeriodEnd, timeZone) }) : null, card]
                .filter(Boolean)
                .join(" · ");
          const warningLine = pastDue
            ? [
                sub.paymentFailedAt
                  ? t("declinedOn", { date: f.billingShortDate(sub.paymentFailedAt, timeZone) })
                  : t("declined"),
                card,
              ]
                .filter(Boolean)
                .join(" · ")
            : undefined;
          return (
            <PlanCard
              key={p.plan}
              name={t(`name${p.plan}`)}
              {...parts}
              badge={undefined}
              highlights={highlights}
              status={pastDue ? "declined" : "current"}
              statusLine={statusLine || undefined}
              warningLine={warningLine}
              action={
                <Button
                  variant={pastDue ? "primary" : "secondary"}
                  block
                  onClick={onPortal}
                  loading={pending === "portal"}
                  loadingText={t("opening")}
                >
                  {pastDue ? t("updateCard") : t("manage")}
                </Button>
              }
            />
          );
        }

        // Sem plano pago: o anual é o destaque (primário). Com plano: o outro é primário, menos com o
        // pagamento recusado, quando o primário é "Atualizar cartão" (um primário por tela).
        const primary = current ? !pastDue : p.plan === "YEARLY";
        return (
          <PlanCard
            key={p.plan}
            name={t(`name${p.plan}`)}
            {...parts}
            highlights={highlights}
            status="available"
            action={
              <Button
                variant={primary ? "primary" : "secondary"}
                block
                onClick={() => onCheckout(p.plan)}
                loading={pending === p.plan}
                loadingText={t("opening")}
              >
                {current ? t(`switch${p.plan}`) : t(`subscribe${p.plan}`)}
              </Button>
            }
          />
        );
      })}
    </PlansGrid>
  );
}
