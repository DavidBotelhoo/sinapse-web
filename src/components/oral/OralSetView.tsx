"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Mic, Shuffle, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Chip, Chips } from "@/components/ui/Chip";
import { ConfirmDialog } from "@/components/ui/Dialog";
import { ProgressBar } from "@/components/ui/StatCard";
import { SelectCheck } from "@/components/study/SelectCheck";
import { SubscriptionNotice } from "@/components/billing/SubscriptionNotice";
import { useAccessGate } from "@/components/billing/useAccessGate";
import { useDeleteOralSet, useOralSet, useStartOralSession, type OralSetDetail } from "@/lib/api/oral";
import { isApiError } from "@/lib/api/base";
import { cn } from "@/lib/cn";
import { useTranslations } from "next-intl";
import { useFormat } from "@/i18n/format";
import { OralSection, backLinkClass } from "./OralSection";

const SIZES = [5, 10, 20] as const;

/**
 * Página do conjunto: domínio geral e por tema, e a escolha da próxima rodada (um tema ou
 * todos, "o professor sorteia") com a quantidade de perguntas.
 */
export function OralSetView({ initial }: { initial: OralSetDetail }) {
  const t = useTranslations("oral");
  const f = useFormat();
  const router = useRouter();
  const gate = useAccessGate();
  const { data: set = initial } = useOralSet(initial.id, initial);
  const start = useStartOralSession();
  const del = useDeleteOralSet();

  const named = set.topics.filter((tp): tp is typeof tp & { topic: string } => tp.topic !== null);
  const [topic, setTopic] = useState<string | null>(null);
  const [size, setSize] = useState<number>(5);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const available = topic === null ? set.questionCount : (named.find((tp) => tp.topic === topic)?.questionCount ?? 0);

  async function onStart() {
    setError(null);
    try {
      const session = await start.mutateAsync({ setId: set.id, topic, size });
      router.push(`/oral/sessao/${session.id}`);
    } catch (err) {
      if (gate.handle(err)) return;
      setError(isApiError(err) ? err.message : t("startError"));
    }
  }

  async function onDelete() {
    try {
      await del.mutateAsync(set.id);
      router.replace("/oral");
    } catch (err) {
      setConfirmDelete(false);
      setError(isApiError(err) ? err.message : t("deleteError"));
    }
  }

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <header className="flex flex-col gap-2">
        <Link href="/oral" className={backLinkClass}>
          <ArrowLeft aria-hidden strokeWidth={1.75} />
          {t("title")}
        </Link>
        <h1 className="m-0 font-display font-bold text-title-1 text-ink text-balance">{set.title}</h1>
        <p className="m-0 font-sans text-body text-ink-muted">
          {t("questionsCount", { count: set.questionCount })}
          {named.length > 0 ? ` · ${t("topicsCount", { count: named.length })}` : ""}
        </p>
      </header>

      {error ? (
        <p role="alert" className="m-0 px-3 py-2 rounded-md bg-danger-soft text-danger font-sans font-medium text-[13px] leading-[18px]">
          {error}
        </p>
      ) : null}

      <div className="grid gap-6 md:grid-cols-[3fr_2fr] md:items-start">
        <div className="min-w-0 flex flex-col gap-6">
          <OralSection title={t("masteryTitle")}>
            <div className="grid gap-2">
              <div className="flex items-baseline gap-3">
                <span className="font-display font-bold text-[40px] leading-none text-ink tabular-nums">
                  {set.mastery === null ? "–" : f.percent(set.mastery)}
                </span>
                <span className="font-sans font-medium text-[14px] leading-5 text-ink-muted">
                  {t("answeredOf", { answered: f.num(set.answeredCount), total: f.num(set.questionCount) })}
                </span>
              </div>
              <ProgressBar value={set.mastery ?? 0} label={t("mastery")} />
              <p className="m-0 font-sans font-medium text-[12px] leading-4 text-ink-muted">{t("masteryHint")}</p>
            </div>

            {named.length > 0 ? (
              <ul className="grid gap-3 m-0 p-0 list-none">
                {set.topics.map((tp) => (
                  <li key={tp.topic ?? "__none"} className="grid gap-[6px]">
                    <div className="flex items-baseline justify-between gap-3 font-sans">
                      <span className="min-w-0 font-semibold text-[14px] leading-5 text-ink">
                        {tp.topic ?? t("noTopic")}
                      </span>
                      <span className="shrink-0 font-medium text-[13px] leading-[18px] text-ink-muted tabular-nums">
                        {tp.mastery === null ? t("notStarted") : f.percent(tp.mastery)} ·{" "}
                        {t("answeredShort", { answered: tp.answeredCount, total: tp.questionCount })}
                      </span>
                    </div>
                    <ProgressBar value={tp.mastery ?? 0} label={tp.topic ?? t("noTopic")} />
                  </li>
                ))}
              </ul>
            ) : null}
          </OralSection>
        </div>

        <aside className="min-w-0 md:sticky md:top-6">
          <OralSection title={t("startTitle")}>
            {gate.blocked ? (
              <SubscriptionNotice what="study" />
            ) : (
              <>
                {named.length > 0 ? (
                  <div className="grid gap-2" role="radiogroup" aria-label={t("topicPick")}>
                    <span className="font-sans font-semibold text-[13px] leading-[18px] text-ink">{t("topicPick")}</span>
                    <TopicOption
                      selected={topic === null}
                      onSelect={() => setTopic(null)}
                      icon={<Shuffle strokeWidth={1.75} />}
                      title={t("allTopics")}
                      meta={t("allTopicsHint")}
                    />
                    {named.map((tp) => (
                      <TopicOption
                        key={tp.topic}
                        selected={topic === tp.topic}
                        onSelect={() => setTopic(tp.topic)}
                        title={tp.topic}
                        meta={t("questionsCount", { count: tp.questionCount })}
                      />
                    ))}
                  </div>
                ) : null}

                <div className="grid gap-2">
                  <span className="font-sans font-semibold text-[13px] leading-[18px] text-ink">{t("sizeLabel")}</span>
                  <Chips group="radio" label={t("sizeLabel")}>
                    {SIZES.map((n) => (
                      <Chip key={n} role="radio" selected={size === n} onClick={() => setSize(n)}>
                        {n}
                      </Chip>
                    ))}
                  </Chips>
                  {available < size ? (
                    <p className="m-0 font-sans font-medium text-[12px] leading-4 text-ink-muted">
                      {t("sizeCapped", { count: available })}
                    </p>
                  ) : null}
                </div>

                <Button
                  variant="primary"
                  size="lg"
                  block
                  iconLeft={<Mic strokeWidth={1.75} />}
                  onClick={onStart}
                  loading={start.isPending}
                  loadingText={t("starting")}
                >
                  {t("start")}
                </Button>
              </>
            )}
          </OralSection>
          <Button
            variant="danger"
            size="sm"
            className="mt-4"
            iconLeft={<Trash2 strokeWidth={1.75} className="size-[18px]" />}
            onClick={() => setConfirmDelete(true)}
          >
            {t("deleteSet")}
          </Button>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={onDelete}
        title={t("deleteTitle")}
        description={t("deleteBody")}
        confirmLabel={t("delete")}
        variant="danger"
        loading={del.isPending}
      />
    </div>
  );
}

function TopicOption({
  selected,
  onSelect,
  icon,
  title,
  meta,
}: {
  selected: boolean;
  onSelect: () => void;
  icon?: React.ReactNode;
  title: string;
  meta: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-label={`${title}, ${meta}`}
      onClick={onSelect}
      className={cn(
        "flex items-center gap-3 min-h-control px-[14px] py-[10px] rounded-lg border-[1.5px] text-left cursor-pointer font-sans",
        "transition-[border-color,background-color] duration-(--dur-fast) ease-out",
        selected ? "border-primary bg-primary-soft" : "border-line bg-surface hover:border-line-strong",
      )}
    >
      {icon ? <span aria-hidden className="text-ink-muted [&_svg]:size-[18px]">{icon}</span> : null}
      <span className="flex-1 min-w-0 grid">
        <span className="font-semibold text-[15px] leading-[22px] text-ink">{title}</span>
        <span className="font-medium text-[13px] leading-[18px] text-ink-muted">{meta}</span>
      </span>
      <SelectCheck checked={selected} className="rounded-full" />
    </button>
  );
}
