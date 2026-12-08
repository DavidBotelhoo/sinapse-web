"use client";

import { CreditCard } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { Invoice } from "@/lib/api/billing";
import { cn } from "@/lib/cn";
import { useTranslations } from "next-intl";
import { useFormat } from "@/i18n/format";

const STATUS_CLASS: Record<Invoice["status"], string> = {
  PAID: "text-success",
  FAILED: "text-danger",
  REFUNDED: "text-ink-muted",
};

export type PaymentsCardProps = {
  invoices: ReadonlyArray<Invoice>;
  timeZone: string;
  /** "Trocar cartão": só com assinatura paga (vai para o portal). */
  onChangeCard?: () => void;
  changingCard?: boolean;
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
};

/** Pagamentos: o histórico de cobranças (pf-pay). */
export function PaymentsCard({
  invoices,
  timeZone,
  onChangeCard,
  changingCard,
  hasMore,
  loadingMore,
  onLoadMore,
}: PaymentsCardProps) {
  const t = useTranslations("billing");
  const f = useFormat();
  return (
    <section
      aria-labelledby="pf-pagamentos"
      className="flex flex-col gap-4 md:gap-5 p-5 md:p-6 rounded-xl border border-line bg-surface"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 id="pf-pagamentos" className="m-0 font-display font-semibold text-[20px] leading-[26px] text-ink">
          {t("payments")}
        </h2>
        {onChangeCard ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={onChangeCard}
            loading={changingCard}
            loadingText={t("opening")}
            iconLeft={<CreditCard aria-hidden strokeWidth={1.75} className="size-[18px]" />}
          >
            {t("changeCard")}
          </Button>
        ) : null}
      </div>
      <ul className="m-0 p-0 list-none">
        {invoices.map((inv, i) => {
          const card = f.cardEnding(inv.paymentMethodLabel);
          return (
            <li
              key={inv.id}
              className={cn(
                "grid items-center gap-x-4 gap-y-1 py-3 font-sans font-medium text-[14px] leading-5 text-ink",
                "grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[minmax(0,1fr)_auto_auto]",
                i > 0 && "border-t border-line",
              )}
            >
              <span className="md:row-span-1 max-md:row-span-2">
                {f.billingDate(inv.date, timeZone)}
                <small className="block font-sans font-medium text-[12px] leading-4 text-ink-muted">
                  {[t(`name${inv.plan}`), card].filter(Boolean).join(" · ")}
                </small>
              </span>
              <span className="tabular-nums text-right">{f.money(inv.amountCents)}</span>
              <span className={cn("font-semibold text-right max-md:col-start-2", STATUS_CLASS[inv.status])}>
                {t(`status${inv.status}`)}
              </span>
            </li>
          );
        })}
      </ul>
      {hasMore ? (
        <Button variant="ghost" size="sm" onClick={onLoadMore} loading={loadingMore} loadingText={t("loading")} className="self-start">
          {t("loadMore")}
        </Button>
      ) : null}
    </section>
  );
}
