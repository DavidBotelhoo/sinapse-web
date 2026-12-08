import { Clock, Flame, ListChecks, Target } from "lucide-react";
import { ProgressBar, Spark, StatCard, StatsGrid, StatUnit, WeekStrip } from "@/components/ui/StatCard";
import type { components } from "@/lib/api/schema";
import { useTranslations } from "next-intl";
import { daysBetween, useFormat } from "@/i18n/format";

type MeStats = components["schemas"]["MeStatsDto"];


function Short({ mobile, desktop }: { mobile: string; desktop: string }) {
  return (
    <>
      <span className="md:hidden">{mobile}</span>
      <span className="max-md:hidden">{desktop}</span>
    </>
  );
}

/** Os quatro StatCards da Início (tela 04). `today` é o dia de hoje do usuário ("AAAA-MM-DD"). */
export function HomeStats({ stats, today }: { stats: MeStats; today: string }) {
  const t = useTranslations("home");
  const f = useFormat();
  const tUi = useTranslations("ui");
  // A semana vai de segunda a domingo.
  const LETTERS = t("weekLetters").split(",");
  const NAMES = t("weekNames").split(",");
  const todayIndex = Math.min(6, Math.max(0, daysBetween(stats.weekStart, today)));
  const studiedNames = NAMES.filter((_, i) => stats.weekStudied[i]);

  const delta = stats.cardsDeltaPct;
  const trend =
    delta === null
      ? undefined
      : delta === 0
        ? { direction: "flat" as const, label: t("sameAsLastWeek") }
        : {
            direction: delta > 0 ? ("up" as const) : ("down" as const),
            label: (
              <Short
                mobile={t("deltaShort", { pct: Math.abs(delta) })}
                desktop={t(delta > 0 ? "deltaMore" : "deltaLess", { pct: Math.abs(delta) })}
              />
            ),
          };

  const hours = Math.floor(stats.minutesThisWeek / 60);
  const minutes = stats.minutesThisWeek % 60;
  const maxMinutes = Math.max(1, ...stats.minutesPerDay);

  return (
    <StatsGrid aria-label={t("yourNumbers")}>
      <StatCard
        tone="accent"
        mobileLayout="split"
        className="max-md:col-span-2"
        icon={<Flame strokeWidth={1.75} />}
        label={tUi("streak")}
        value={stats.streak}
        unit={f.daysUnit(stats.streak)}
        footer={
          <>
            <WeekStrip
              days={LETTERS.map((letter, i) => ({
                letter: letter ?? "",
                done: stats.weekStudied[i],
                today: i === todayIndex,
              }))}
            />
            <span className="sr-only">
              {studiedNames.length > 0
                ? t("studiedDays", { days: f.list(studiedNames) })
                : t("noStudiedDays")}
            </span>
          </>
        }
      />
      <StatCard
        icon={<ListChecks strokeWidth={1.75} />}
        label={<Short mobile={t("cards")} desktop={t("cardsStudied")} />}
        value={f.num(stats.cardsThisWeek)}
        trend={trend}
      />
      <StatCard
        icon={<Clock strokeWidth={1.75} />}
        label={<Short mobile={t("hours")} desktop={t("hoursStudied")} />}
        value={
          hours > 0 ? (
            <>
              {hours}
              <StatUnit>h</StatUnit>
              {minutes}
            </>
          ) : (
            minutes
          )
        }
        unit="min"
        footer={
          <div className="grid gap-2">
            <Spark
              className="max-md:h-6"
              bars={stats.minutesPerDay.map((m, i) => ({
                height: (m / maxMinutes) * 100,
                today: i === todayIndex,
              }))}
            />
            <span className="max-md:hidden font-sans font-medium text-[12px] leading-4 text-ink-muted">
              {t("thisWeek")}
            </span>
          </div>
        }
      />
      <StatCard
        mobileLayout="inline"
        className="max-md:col-span-2"
        icon={<Target strokeWidth={1.75} />}
        label={t("accuracy")}
        value={stats.accuracy7d ?? "–"}
        unit={stats.accuracy7d === null ? undefined : "%"}
        footer={
          <div className="grid gap-2">
            <ProgressBar value={stats.accuracy7d ?? 0} label={t("accuracy")} />
            <span className="font-sans font-medium text-[12px] leading-4 text-ink-muted">
              {stats.accuracy7d === null ? t("noRatings") : t("accuracyHint")}
            </span>
          </div>
        }
      />
    </StatsGrid>
  );
}
