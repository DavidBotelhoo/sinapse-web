"use client";

import Link from "next/link";
import { Mic, Plus } from "lucide-react";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { EmptyState } from "@/components/ui/EmptyState";
import { ProgressBar } from "@/components/ui/StatCard";
import { StudyTabs } from "@/components/study/StudyTabs";
import { useOralSets, type OralSetSummary } from "@/lib/api/oral";
import { useTranslations } from "next-intl";
import { useFormat } from "@/i18n/format";

export default function OralPage() {
  const t = useTranslations("oral");
  const sets = useOralSets();
  const items = sets.data ?? [];

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <StudyTabs current="oral" />
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="m-0 font-display font-bold text-title-1 text-ink">{t("title")}</h1>
          <p className="m-0 font-sans text-body text-ink-muted">{t("subtitle")}</p>
        </div>
        {items.length > 0 ? (
          <ButtonLink href="/oral/novo" iconLeft={<Plus aria-hidden strokeWidth={1.75} />}>
            {t("newSet")}
          </ButtonLink>
        ) : null}
      </header>

      {sets.isLoading ? (
        <p className="m-0 text-center font-sans text-ink-muted py-10">{t("loading")}</p>
      ) : sets.isError ? (
        <p role="alert" className="m-0 px-3 py-2 rounded-md bg-danger-soft text-danger font-sans font-medium text-[13px] leading-[18px]">
          {t("loadError")}
        </p>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Mic strokeWidth={1.75} />}
          title={t("emptyTitle")}
          body={t("emptyBody")}
          primaryAction={
            <ButtonLink href="/oral/novo" iconLeft={<Plus aria-hidden strokeWidth={1.75} />}>
              {t("newSet")}
            </ButtonLink>
          }
        />
      ) : (
        <ul className="grid gap-4 m-0 p-0 list-none sm:grid-cols-2 lg:grid-cols-3">
          {items.map((set) => (
            <li key={set.id}>
              <OralSetCard set={set} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function OralSetCard({ set }: { set: OralSetSummary }) {
  const t = useTranslations("oral");
  const f = useFormat();
  return (
    <article className="relative grid content-start gap-3 h-full p-5 rounded-lg border border-line bg-surface transition-[transform,box-shadow] duration-(--dur-base) ease-out hover:-translate-y-[2px] hover:shadow-md">
      <h2 className="m-0 font-display font-semibold text-[18px] leading-6 text-ink text-balance line-clamp-2">
        <Link
          href={`/oral/${set.id}`}
          className="text-inherit no-underline after:content-[''] after:absolute after:inset-0 after:rounded-[inherit]"
        >
          {set.title}
        </Link>
      </h2>
      <p className="m-0 font-sans font-medium text-[13px] leading-[18px] text-ink-muted">
        {t("questionsCount", { count: set.questionCount })} ·{" "}
        {t("answeredOf", { answered: f.num(set.answeredCount), total: f.num(set.questionCount) })}
      </p>
      <div className="grid gap-[6px] mt-1">
        <div className="flex items-baseline justify-between gap-2 font-sans">
          <span className="font-semibold text-[13px] leading-[18px] text-ink-muted">{t("mastery")}</span>
          <span className="font-bold text-[15px] leading-5 text-ink tabular-nums">
            {set.mastery === null ? t("notStarted") : f.percent(set.mastery)}
          </span>
        </div>
        <ProgressBar value={set.mastery ?? 0} label={t("mastery")} />
      </div>
    </article>
  );
}
