"use client";

import { CheckCircle2, ChevronDown, CircleAlert, CircleDashed, CircleX, MessageCircleQuestion } from "lucide-react";
import { Tag } from "@/components/ui/Tag";
import type { OralAttempt } from "@/lib/api/oral";
import { cn } from "@/lib/cn";
import { useTranslations } from "next-intl";
import { useFormat } from "@/i18n/format";

type Verdict = "great" | "good" | "partial" | "low";

export function verdictOf(score: number): Verdict {
  if (score >= 85) return "great";
  if (score >= 60) return "good";
  if (score >= 30) return "partial";
  return "low";
}

const VERDICT_TONE: Record<Verdict, string> = {
  great: "text-success",
  good: "text-success",
  partial: "text-warning",
  low: "text-danger",
};

/**
 * A correção de uma resposta: nota, cada ponto da rubrica (coberto, em
 * parte ou faltou), afirmações erradas, a repergunta e, fechadas, a resposta dada e a esperada.
 */
export function OralResult({ attempt }: { attempt: OralAttempt }) {
  const t = useTranslations("oral");
  const f = useFormat();
  const verdict = verdictOf(attempt.score);

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1">
          <span className="font-sans font-semibold text-[13px] leading-[18px] text-ink-muted">{t("scoreLabel")}</span>
          <div className="flex items-baseline gap-3">
            <span className="font-display font-bold text-[44px] leading-none text-ink tabular-nums">
              {f.percent(attempt.score)}
            </span>
            <span className={cn("font-sans font-bold text-[16px] leading-[22px]", VERDICT_TONE[verdict])}>
              {t(`verdict.${verdict}`)}
            </span>
          </div>
        </div>
        {attempt.reviewed ? (
          <div className="grid justify-items-end gap-1">
            <Tag tone="brand">{t("reviewed")}</Tag>
            {attempt.originalScore !== null ? (
              <span className="font-sans font-medium text-[12px] leading-4 text-ink-muted">
                {t("originalScore", { score: f.percent(attempt.originalScore) })}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>

      <section className="grid gap-2" aria-labelledby={`pts-${attempt.id}`}>
        <h3 id={`pts-${attempt.id}`} className="m-0 font-sans font-semibold text-[14px] leading-5 text-ink">
          {t("pointsTitle")}
        </h3>
        <ul className="grid gap-2 m-0 p-0 list-none">
          {attempt.points.map((p, i) => (
            <li key={i} className="flex items-start gap-3 p-3 rounded-md border border-line bg-surface">
              <PointIcon status={p.status} />
              <div className="grid gap-[2px] min-w-0">
                <span className="font-sans font-semibold text-[14px] leading-5 text-ink">{p.text}</span>
                <span className="font-sans font-medium text-[13px] leading-[18px] text-ink-muted">
                  {t(`point.${p.status}`)}
                  {p.note ? ` · ${p.note}` : ""}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {attempt.errors.length > 0 ? (
        <section className="grid gap-2 p-4 rounded-lg bg-warning-soft">
          <h3 className="flex items-center gap-2 m-0 font-sans font-semibold text-[14px] leading-5 text-warning [&_svg]:size-[18px]">
            <CircleAlert aria-hidden strokeWidth={1.75} />
            {t("errorsTitle")}
          </h3>
          <ul className="grid gap-1 m-0 pl-5 font-sans text-[14px] leading-5 text-ink">
            {attempt.errors.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        </section>
      ) : null}

      {attempt.followUp ? (
        <section className="flex items-start gap-3 p-4 rounded-lg border border-line bg-surface">
          <MessageCircleQuestion aria-hidden strokeWidth={1.75} className="size-5 shrink-0 text-ink-muted mt-[2px]" />
          <div className="grid gap-1">
            <h3 className="m-0 font-sans font-semibold text-[13px] leading-[18px] text-ink-muted">{t("followUpTitle")}</h3>
            <p className="m-0 font-sans text-[15px] leading-[22px] text-ink">{attempt.followUp}</p>
          </div>
        </section>
      ) : null}

      <div className="grid gap-2">
        <Disclosure title={t("yourAnswer")}>{attempt.transcript}</Disclosure>
        <Disclosure title={t("referenceAnswer")}>{attempt.referenceAnswer}</Disclosure>
      </div>
    </div>
  );
}

function PointIcon({ status }: { status: OralAttempt["points"][number]["status"] }) {
  const cls = "size-5 shrink-0 mt-[1px]";
  if (status === "covered") return <CheckCircle2 aria-hidden strokeWidth={1.75} className={cn(cls, "text-success")} />;
  if (status === "partial") return <CircleDashed aria-hidden strokeWidth={1.75} className={cn(cls, "text-warning")} />;
  return <CircleX aria-hidden strokeWidth={1.75} className={cn(cls, "text-danger")} />;
}

function Disclosure({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="group rounded-md border border-line bg-surface">
      <summary className="flex items-center justify-between gap-3 min-h-control px-4 cursor-pointer list-none font-sans font-semibold text-[14px] leading-5 text-ink [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown
          aria-hidden
          strokeWidth={1.75}
          className="size-[18px] text-ink-muted transition-transform duration-(--dur-fast) group-open:rotate-180"
        />
      </summary>
      <p className="m-0 px-4 pb-4 font-sans text-[15px] leading-[22px] text-ink-muted whitespace-pre-line">{children}</p>
    </details>
  );
}
