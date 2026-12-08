"use client";

import { Flame, Play } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { StudyToday } from "@/lib/api/study";
import { useTranslations } from "next-intl";
import { useFormat, type Format } from "@/i18n/format";
import type { Messages } from "@/i18n/messages";

export type TodayReviewBannerProps = {
  today: StudyToday;
  onReview: () => void;
  loading?: boolean;
  error?: string | null;
};

/** "32 cards vencem hoje em 3 decks, cerca de 20 minutos. 5 estão atrasados." */
type StudyT = (key: keyof Messages["study"], values?: Record<string, string | number>) => string;

export function todaySentence(today: StudyToday, t: StudyT, f: Format) {
  const total = today.dueToday + today.overdue;
  if (total === 0) return t("todayNothing");
  const minutes = Math.max(1, today.estimatedMinutes);
  let text = t("todaySentence", {
    cards: f.cards(total),
    total,
    decks: t("decksCount", { count: today.deckCount }),
    minutes,
  });
  if (today.overdue > 0) text += t("todayOverdue", { count: today.overdue });
  return text;
}

/** Atalho "Revisão de hoje" no topo de /estudar (st-hero). */
export function TodayReviewBanner({ today, onReview, loading, error }: TodayReviewBannerProps) {
  const total = today.dueToday + today.overdue;
  const t = useTranslations("study");
  const f = useFormat();
  return (
    <section
      aria-labelledby="st-hoje"
      className="flex flex-wrap items-center gap-5 p-6 rounded-xl bg-primary text-on-primary"
    >
      <span
        aria-hidden
        className="grid place-items-center size-[52px] shrink-0 rounded-full bg-on-primary/14 [&_svg]:size-6"
      >
        <Flame strokeWidth={1.75} />
      </span>
      <div className="flex-[1_1_260px] min-w-0">
        <h2 id="st-hoje" className="m-0 font-display font-bold text-[22px] leading-7">
          {t("todayTitle")}
        </h2>
        <p className="m-0 mt-[2px] opacity-85">{todaySentence(today, t, f)}</p>
        {error ? (
          <p role="alert" className="m-0 mt-2 font-semibold">
            {error}
          </p>
        ) : null}
      </div>
      {total > 0 ? (
        <Button
          variant="secondary"
          size="lg"
          onClick={onReview}
          loading={loading}
          loadingText={t("buildingSession")}
          iconLeft={<Play aria-hidden strokeWidth={1.75} className="size-5" />}
          className="max-md:w-full"
        >
          {t("reviewNow")}
        </Button>
      ) : null}
    </section>
  );
}
