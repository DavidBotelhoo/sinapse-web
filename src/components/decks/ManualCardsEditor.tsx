"use client";

import { useId, useState } from "react";
import { flushSync } from "react-dom";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { cardTextareaClass } from "./CardEditInline";
import { useTranslations } from "next-intl";

export type CardDraft = {
  key: string;
  question: string;
  answer: string;
  /** Tem texto, mas falta a pergunta ou a resposta (marcado ao tentar salvar). */
  invalid?: boolean;
};

let draftSeq = 0;
export function newDraft(): CardDraft {
  draftSeq += 1;
  return { key: `draft-${draftSeq}`, question: "", answer: "" };
}

export function draftHasText(d: CardDraft) {
  return d.question.trim() !== "" || d.answer.trim() !== "";
}

export function draftComplete(d: CardDraft) {
  return d.question.trim() !== "" && d.answer.trim() !== "";
}

/**
 * Põe o foco na pergunta (ou na resposta) de um card do editor e rola até ele. Chame depois de a
 * mudança já estar na tela (`flushSync`): sem esperar um quadro, o que a pessoa digitar logo em
 * seguida já cai no card certo.
 */
export function focusDraft(key: string, field: "question" | "answer" = "question") {
  const el = document.querySelector<HTMLTextAreaElement>(
    `[data-draft="${key}"] textarea[data-field="${field}"]`,
  );
  if (!el) return;
  el.focus({ preventScroll: true });
  el.closest("li")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

export type ManualCardsEditorProps = {
  drafts: ReadonlyArray<CardDraft>;
  onChange: (drafts: CardDraft[]) => void;
  disabled?: boolean;
};

/**
 * Vários cards escritos à mão no modal "Adicionar mais cards": cada bloco tem pergunta e resposta,
 * "Adicionar outro card" (ou Ctrl/⌘ + Enter) abre mais um no fim e já põe o foco nele.
 */
export function ManualCardsEditor({ drafts, onChange, disabled }: ManualCardsEditorProps) {
  const t = useTranslations("decks");
  const tUi = useTranslations("ui");
  const id = useId();
  // O modal só monta no navegador (portal), então dá para ler o navigator direto.
  const [isMac] = useState(() => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform));

  function update(key: string, patch: Partial<Pick<CardDraft, "question" | "answer">>) {
    onChange(drafts.map((d) => (d.key === key ? { ...d, ...patch, invalid: false } : d)));
  }

  function add() {
    const draft = newDraft();
    flushSync(() => onChange([...drafts, draft]));
    focusDraft(draft.key);
  }

  function remove(index: number) {
    const next = drafts.filter((_, i) => i !== index);
    flushSync(() => onChange(next));
    const neighbor = next[Math.min(index, next.length - 1)];
    if (neighbor) focusDraft(neighbor.key);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      if (!disabled) add();
    }
  }

  return (
    <div className="grid gap-3">
      <ol
        aria-label={t("newCardsList")}
        className="m-0 p-0 list-none grid gap-3 max-h-[min(52dvh,440px)] overflow-y-auto overscroll-contain"
      >
        {drafts.map((draft, index) => {
          const n = String(index + 1).padStart(2, "0");
          const qId = `${id}-${draft.key}-q`;
          const aId = `${id}-${draft.key}-a`;
          const errId = `${id}-${draft.key}-err`;
          return (
            <li
              key={draft.key}
              data-draft={draft.key}
              className={cn(
                "grid gap-3 p-4 rounded-lg border bg-bg",
                draft.invalid ? "border-danger" : "border-line",
              )}
            >
              <div className="flex items-center justify-between gap-2 min-h-8">
                <span className="font-sans font-bold text-[13px] leading-[18px] text-ink-muted tabular-nums">
                  {t("draftLabel", { n })}
                </span>
                {drafts.length > 1 ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    iconOnly
                    aria-label={t("removeDraft", { n: index + 1 })}
                    onClick={() => remove(index)}
                    disabled={disabled}
                    className="-my-1 -mr-2"
                  >
                    <X strokeWidth={1.75} className="size-[18px]" />
                  </Button>
                ) : null}
              </div>
              <div className="grid gap-[6px]">
                <label htmlFor={qId} className="font-sans font-semibold text-[13px] leading-[18px] text-ink-muted">
                  {tUi("question")}
                </label>
                <textarea
                  id={qId}
                  data-field="question"
                  // O Dialog abre com o foco aqui, não nas abas.
                  data-autofocus={index === 0 || undefined}
                  rows={2}
                  maxLength={4000}
                  value={draft.question}
                  onChange={(e) => update(draft.key, { question: e.target.value })}
                  onKeyDown={onKeyDown}
                  disabled={disabled}
                  aria-invalid={(draft.invalid && !draft.question.trim()) || undefined}
                  aria-describedby={draft.invalid ? errId : undefined}
                  className={cn(cardTextareaClass, draft.invalid && !draft.question.trim() && "border-danger")}
                />
              </div>
              <div className="grid gap-[6px]">
                <label htmlFor={aId} className="font-sans font-semibold text-[13px] leading-[18px] text-ink-muted">
                  {tUi("answer")}
                </label>
                <textarea
                  id={aId}
                  data-field="answer"
                  rows={3}
                  maxLength={8000}
                  value={draft.answer}
                  onChange={(e) => update(draft.key, { answer: e.target.value })}
                  onKeyDown={onKeyDown}
                  disabled={disabled}
                  aria-invalid={(draft.invalid && !draft.answer.trim()) || undefined}
                  aria-describedby={draft.invalid ? errId : undefined}
                  className={cn(cardTextareaClass, draft.invalid && !draft.answer.trim() && "border-danger")}
                />
              </div>
              {draft.invalid ? (
                <p id={errId} className="m-0 font-sans font-medium text-[13px] leading-[18px] text-danger">
                  {t("draftIncomplete")}
                </p>
              ) : null}
            </li>
          );
        })}
      </ol>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <Button
          variant="secondary"
          size="sm"
          iconLeft={<Plus strokeWidth={1.75} className="size-[18px]" />}
          onClick={add}
          disabled={disabled}
        >
          {t("addAnother")}
        </Button>
        <p className="hidden sm:block m-0 font-sans font-medium text-[13px] leading-[18px] text-ink-faint">
          {t("addAnotherShortcut", { key: isMac ? "⌘" : "Ctrl" })}
        </p>
      </div>
    </div>
  );
}
