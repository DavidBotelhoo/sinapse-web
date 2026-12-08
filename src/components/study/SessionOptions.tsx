"use client";

import { useId } from "react";
import { Shuffle } from "lucide-react";
import { Chip } from "@/components/ui/Chip";
import { SegmentedTabs } from "@/components/ui/SegmentedTabs";
import type { SessionLimit, SessionOrder } from "@/lib/api/study";
import { cn } from "@/lib/cn";
import { useTranslations } from "next-intl";

const LIMITS: ReadonlyArray<SessionLimit> = [10, 20, 30, null];

export type SessionOptionsProps = {
  limit: SessionLimit;
  onLimitChange: (limit: SessionLimit) => void;
  order: SessionOrder;
  onOrderChange: (order: SessionOrder) => void;
  className?: string;
};

/** "Quantos cards" e "Ordem". No desktop ficam no painel; no celular, abaixo da grade. */
export function SessionOptions({ limit, onLimitChange, order, onOrderChange, className }: SessionOptionsProps) {
  const id = useId();
  const t = useTranslations("study");
  return (
    <div className={cn("flex flex-wrap gap-4 md:gap-5", className)}>
      <div className="flex flex-col gap-2">
        <p id={`${id}-qtd`} className="m-0 font-sans font-semibold text-[13px] leading-[18px] text-ink-muted">
          {t("howMany")}
        </p>
        <div role="radiogroup" aria-labelledby={`${id}-qtd`} className="flex flex-wrap gap-2">
          {LIMITS.map((l) => (
            <Chip
              key={l ?? "all"}
              role="radio"
              selected={limit === l}
              onClick={() => onLimitChange(l)}
              className="tabular-nums"
            >
              {l ?? t("all")}
            </Chip>
          ))}
        </div>
      </div>
      <div className="flex-[1_1_260px] flex flex-col gap-2">
        <p className="m-0 font-sans font-semibold text-[13px] leading-[18px] text-ink-muted">{t("order")}</p>
        <SegmentedTabs<SessionOrder>
          as="radio"
          variant="block"
          ariaLabel={t("order")}
          value={order}
          onChange={onOrderChange}
          items={[
            { value: "DUE_FIRST", label: t("dueFirst") },
            { value: "SHUFFLE", label: t("shuffle"), icon: <Shuffle aria-hidden strokeWidth={1.75} /> },
          ]}
        />
      </div>
    </div>
  );
}
