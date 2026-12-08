"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { CircleCheck, Crown, Infinity as InfinityIcon, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useCurrentUser } from "@/components/app/MeProvider";
import { ProfileCard } from "@/components/profile/ProfileCard";
import { isApiError } from "@/lib/api/base";
import {
  useCheckout,
  useInvoices,
  usePlans,
  usePortal,
  useSubscription,
  type InvoiceList,
  type Plans,
  type Subscription,
  type SubscriptionPlan,
} from "@/lib/api/billing";
import { meKey, type Me } from "@/lib/api/useMe";
import { PaymentNotice } from "./PaymentNotice";
import { PaymentsCard } from "./PaymentsCard";
import { PlanOptions, currentPaidPlan } from "./PlanOptions";
import { useTranslations } from "next-intl";
import { useFormat } from "@/i18n/format";

export type BillingPageProps = {
  initialPlans: Plans;
  initialSubscription: Subscription;
  initialInvoices: InvoiceList;
};

/** Aba Assinatura (telas 26, 27 e 28): situação, planos, pagamentos e cancelar. */
export function BillingPage({ initialPlans, initialSubscription, initialInvoices }: BillingPageProps) {
  const t = useTranslations("billing");
  const me = useCurrentUser();
  const tz = me.timezone;
  const qc = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const plans = usePlans(initialPlans).data ?? initialPlans;
  const sub = useSubscription(initialSubscription).data ?? initialSubscription;
  const invoicesQ = useInvoices(initialInvoices);
  const invoices = invoicesQ.data?.pages.flatMap((p) => p.items) ?? initialInvoices.items;

  const checkout = useCheckout();
  const portal = usePortal();
  const [pending, setPending] = useState<SubscriptionPlan | "portal" | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Volta do provedor (?checkout=sucesso|cancelado, ?portal=…): avisa, busca de novo e limpa a URL.
  const [returned] = useState(() => params.get("checkout"));
  const handledReturn = useRef(false);
  useEffect(() => {
    if (handledReturn.current) return;
    handledReturn.current = true;
    if (!params.get("checkout") && !params.get("portal")) return;
    void qc.invalidateQueries({ queryKey: ["billing"] });
    void qc.invalidateQueries({ queryKey: meKey });
    router.replace(pathname, { scroll: false });
  }, [params, pathname, qc, router]);

  // O acesso (estudar e importar) segue a assinatura: o resto do app lê de ["me"].
  useEffect(() => {
    qc.setQueryData<Me>(meKey, (prev) => (prev ? { ...prev, subscription: sub } : prev));
  }, [qc, sub]);

  function goCheckout(plan: SubscriptionPlan) {
    setError(null);
    setPending(plan);
    checkout.mutate(plan, {
      onError: (err) => {
        setPending(null);
        setError(
          isApiError(err) && err.status === 409
            ? t("checkoutConflict")
            : t("checkoutError"),
        );
      },
    });
  }

  function goPortal() {
    setError(null);
    setPending("portal");
    portal.mutate(undefined, {
      onError: (err) => {
        setPending(null);
        setError(
          isApiError(err) && err.status === 409
            ? t("portalConflict")
            : t("portalError"),
        );
      },
    });
  }

  const paid = currentPaidPlan(sub);
  const canceled = sub.status === "CANCELED" || sub.cancelAtPeriodEnd;
  const canCancel = Boolean(paid) && !canceled;

  return (
    <div className="flex flex-col gap-7 md:gap-8">
      {returned === "sucesso" ? (
        <PaymentNotice tone="info" icon={<CircleCheck strokeWidth={1.75} />} title={t("paymentSentTitle")}>
          {t("paymentSentBody")}
        </PaymentNotice>
      ) : returned === "cancelado" ? (
        <PaymentNotice tone="info" icon={<Crown strokeWidth={1.75} />} title={t("paymentCanceledTitle")}>
          {t("paymentCanceledBody")}
        </PaymentNotice>
      ) : null}

      <StatusNotice sub={sub} timeZone={tz} />

      {error ? (
        <p role="alert" className="m-0 px-3 py-2 rounded-md bg-danger-soft text-danger font-sans font-medium text-[13px] leading-[18px]">
          {error}
        </p>
      ) : null}

      {sub.lifetime ? (
        <ProfileCard
          titleId="pf-vitalicio"
          title={t("lifetimeTitle")}
          subtitle={t("lifetimeSubtitle")}
        >
          <p className="m-0 flex items-center gap-2 text-ink-muted [&_svg]:size-5">
            <InfinityIcon aria-hidden strokeWidth={1.75} />
            {t("lifetimeBody")}
          </p>
        </ProfileCard>
      ) : (
        <ProfileCard
          titleId="pf-plano"
          title={t("planTitle")}
          subtitle={t("planSubtitle")}
        >
          <PlanOptions
            plans={plans}
            subscription={sub}
            timeZone={tz}
            onCheckout={goCheckout}
            onPortal={goPortal}
            pending={pending}
          />
        </ProfileCard>
      )}

      {invoices.length > 0 ? (
        <PaymentsCard
          invoices={invoices}
          timeZone={tz}
          onChangeCard={paid ? goPortal : undefined}
          changingCard={pending === "portal"}
          hasMore={Boolean(invoicesQ.hasNextPage)}
          loadingMore={invoicesQ.isFetchingNextPage}
          onLoadMore={() => invoicesQ.fetchNextPage()}
        />
      ) : null}

      {canCancel ? (
        <div className="flex max-md:justify-center">
          <Button variant="danger" size="sm" onClick={goPortal}>
            {t("cancelSubscription")}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

/** O aviso do topo para cada situação (telas 27 e 28; teste grátis e sem assinatura, sem tela). */
function StatusNotice({ sub, timeZone }: { sub: Subscription; timeZone: string }) {
  const t = useTranslations("billing");
  const f = useFormat();
  if (sub.lifetime) return null;

  if (sub.status === "PAST_DUE") {
    return (
      <PaymentNotice role="alert" icon={<TriangleAlert strokeWidth={1.75} />} title={t("pastDueTitle")}>
        {sub.graceUntil
          ? t("pastDueBodyUntil", { date: f.billingShortDate(sub.graceUntil, timeZone) })
          : t("pastDueBody")}
      </PaymentNotice>
    );
  }

  if (sub.status === "TRIALING") {
    return (
      <PaymentNotice tone="info" icon={<Crown strokeWidth={1.75} />} title={
        sub.trialEndsAt ? t("trialUntil", { date: f.billingDate(sub.trialEndsAt, timeZone) }) : t("trialing")
      }>
        {t("trialBody")}
      </PaymentNotice>
    );
  }

  if (sub.status === "EXPIRED" || sub.status === "NONE") {
    const title = sub.plan
      ? t("ended")
      : sub.trialEndsAt
        ? t("trialEnded")
        : t("neverSubscribed");
    return (
      <PaymentNotice icon={<Crown strokeWidth={1.75} />} title={title}>
        {t("endedBody")}
      </PaymentNotice>
    );
  }

  return null;
}
