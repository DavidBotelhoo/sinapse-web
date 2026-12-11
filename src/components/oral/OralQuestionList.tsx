"use client";

import { useId, useState } from "react";
import { ChevronUp, PenLine, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Tag } from "@/components/ui/Tag";
import { cardTextareaClass } from "@/components/decks/CardEditInline";
import { cn } from "@/lib/cn";
import { useTranslations } from "next-intl";
import { isIncomplete, MAX_POINTS, pointsOf, type QuestionDraft } from "./questionDraft";

const PAGE = 20;

/**
 * Prévia das perguntas lidas do arquivo (cd- da tela Criar deck): fechadas mostram o tema, a
 * pergunta e quantos pontos têm; abertas editam tema, pergunta, resposta esperada e pontos.
 * As que faltam resposta ou pontos ficam em destaque, e as completadas pela IA levam a marca.
 */
export function OralQuestionList({
  drafts,
  onChange,
  disabled,
}: {
  drafts: QuestionDraft[];
  onChange: (next: QuestionDraft[]) => void;
  disabled?: boolean;
}) {
  const [shown, setShown] = useState(PAGE);
  const t = useTranslations("oral");

  function update(key: string, change: Partial<QuestionDraft>) {
    onChange(drafts.map((d) => (d.key === key ? { ...d, ...change } : d)));
  }

  const visible = drafts.slice(0, shown);
  const rest = drafts.length - visible.length;

  return (
    <div className="grid gap-3">
      <ul className="grid gap-2 m-0 p-0 list-none">
        {visible.map((draft, index) => (
          <QuestionRow
            key={draft.key}
            draft={draft}
            index={index}
            disabled={disabled}
            onUpdate={(change) => update(draft.key, change)}
            onRemove={() => onChange(drafts.filter((d) => d.key !== draft.key))}
          />
        ))}
      </ul>
      {rest > 0 ? (
        <Button variant="secondary" size="sm" className="justify-self-center" onClick={() => setShown(shown + PAGE)}>
          {t("showMore", { count: Math.min(rest, PAGE) })}
        </Button>
      ) : null}
    </div>
  );
}

function QuestionRow({
  draft,
  index,
  disabled,
  onUpdate,
  onRemove,
}: {
  draft: QuestionDraft;
  index: number;
  disabled?: boolean;
  onUpdate: (change: Partial<QuestionDraft>) => void;
  onRemove: () => void;
}) {
  const t = useTranslations("oral");
  const id = useId();
  const incomplete = isIncomplete(draft);
  const points = pointsOf(draft);

  const header = (
    <div className="flex items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-[6px] min-w-0">
        <span className="font-sans font-bold text-[12px] leading-4 text-ink-muted tabular-nums">{index + 1}</span>
        <Tag tone={draft.topic.trim() ? "brand" : "neutral"}>{draft.topic.trim() || t("noTopic")}</Tag>
        {draft.aiGenerated ? (
          <Tag icon={<Sparkles strokeWidth={1.75} />}>{t("aiGenerated")}</Tag>
        ) : null}
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <IconButton
          label={draft.open ? t("closeEdit") : t("edit")}
          onClick={() => onUpdate({ open: !draft.open })}
          disabled={disabled}
        >
          {draft.open ? <ChevronUp strokeWidth={1.75} /> : <PenLine strokeWidth={1.75} />}
        </IconButton>
        <IconButton label={t("remove")} onClick={onRemove} disabled={disabled}>
          <Trash2 strokeWidth={1.75} />
        </IconButton>
      </div>
    </div>
  );

  if (!draft.open) {
    return (
      <li
        className={cn(
          "grid gap-2 p-4 rounded-lg border",
          incomplete ? "border-warning bg-warning-soft" : "border-line bg-bg",
        )}
      >
        {header}
        <p className="m-0 font-sans font-semibold text-[15px] leading-[22px] text-ink whitespace-pre-line">
          {draft.question.trim() || t("questionMissing")}
        </p>
        {incomplete ? (
          <p className="m-0 font-sans font-semibold text-[14px] leading-5 text-warning">{t("incomplete")}</p>
        ) : (
          <p className="m-0 font-sans font-medium text-[13px] leading-[18px] text-ink-muted">
            {t("pointsCount", { count: points.length })}
          </p>
        )}
      </li>
    );
  }

  return (
    <li className="grid gap-3 p-4 rounded-lg border border-primary bg-surface">
      {header}
      <Field id={`${id}-topic`} label={t("topicLabel")}>
        <input
          id={`${id}-topic`}
          value={draft.topic}
          maxLength={120}
          placeholder={t("noTopic")}
          onChange={(e) => onUpdate({ topic: e.target.value })}
          disabled={disabled}
          className={cn(cardTextareaClass, "min-h-0 h-control-sm")}
        />
      </Field>
      <Field id={`${id}-q`} label={t("questionLabel")}>
        <textarea
          id={`${id}-q`}
          rows={2}
          maxLength={2000}
          value={draft.question}
          onChange={(e) => onUpdate({ question: e.target.value })}
          disabled={disabled}
          aria-invalid={!draft.question.trim() || undefined}
          className={cn(cardTextareaClass, !draft.question.trim() && "border-danger")}
        />
      </Field>
      <Field id={`${id}-a`} label={t("expectedAnswerLabel")}>
        <textarea
          id={`${id}-a`}
          rows={3}
          maxLength={8000}
          value={draft.answer}
          onChange={(e) => onUpdate({ answer: e.target.value })}
          disabled={disabled}
          aria-invalid={!draft.answer.trim() || undefined}
          className={cn(cardTextareaClass, !draft.answer.trim() && "border-danger")}
        />
      </Field>
      <Field id={`${id}-p`} label={t("pointsLabel")} hint={t("pointsHint", { max: MAX_POINTS })}>
        <textarea
          id={`${id}-p`}
          rows={4}
          value={draft.points}
          onChange={(e) => onUpdate({ points: e.target.value })}
          disabled={disabled}
          aria-invalid={points.length === 0 || undefined}
          className={cn(cardTextareaClass, points.length === 0 && "border-danger")}
        />
      </Field>
    </li>
  );
}

function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-[6px] min-w-0">
      <label htmlFor={id} className="font-sans font-semibold text-[13px] leading-[18px] text-ink">
        {label}
      </label>
      {children}
      {hint ? <p className="m-0 text-[12px] leading-4 font-medium text-ink-muted">{hint}</p> : null}
    </div>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="grid place-items-center size-control-sm rounded-full bg-transparent text-ink-muted cursor-pointer hover:bg-surface-2 hover:text-ink disabled:opacity-50 disabled:cursor-default [&_svg]:size-[18px]"
    >
      {children}
    </button>
  );
}
