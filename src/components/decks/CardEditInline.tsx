"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { CardImage } from "@/lib/api/cards";
import { CardSideField } from "./CardSideField";
import { useTranslations } from "next-intl";

/** O que mudou: imagem `null` sai do card; ausente, fica como estava. */
export type CardEditValues = {
  question: string;
  answer: string;
  questionImageId?: string | null;
  answerImageId?: string | null;
};

export type CardEditInlineProps = {
  initialQuestion: string;
  initialAnswer: string;
  initialQuestionImage?: CardImage | null;
  initialAnswerImage?: CardImage | null;
  saving?: boolean;
  onSave: (values: CardEditValues) => void;
  onCancel: () => void;
  onDelete: () => void;
};

export const cardTextareaClass =
  "block w-full min-h-16 px-3 py-[10px] rounded-md border border-line-strong bg-surface " +
  "font-sans text-[15px] leading-[22px] text-ink resize-y " +
  "focus:border-primary focus:shadow-[0_0_0_3px_var(--color-primary-soft)] focus:outline-0";

/**
 * Edição na própria linha (dk-edit, tela 21): ocupa o lugar da linha do card. Abre com o foco em
 * "Pergunta"; Escape cancela.
 */
export function CardEditInline({
  initialQuestion,
  initialAnswer,
  initialQuestionImage = null,
  initialAnswerImage = null,
  saving,
  onSave,
  onCancel,
  onDelete,
}: CardEditInlineProps) {
  const [question, setQuestion] = useState(initialQuestion);
  const [answer, setAnswer] = useState(initialAnswer);
  const [questionImage, setQuestionImage] = useState<CardImage | null>(initialQuestionImage);
  const [answerImage, setAnswerImage] = useState<CardImage | null>(initialAnswerImage);
  const [uploading, setUploading] = useState({ question: false, answer: false });
  const busy = uploading.question || uploading.answer;
  const questionRef = useRef<HTMLTextAreaElement>(null);
  const id = useId();
  const t = useTranslations("decks");
  const tUi = useTranslations("ui");
  const tCommon = useTranslations("common");
  const questionImageChanged = (questionImage?.id ?? null) !== (initialQuestionImage?.id ?? null);
  const answerImageChanged = (answerImage?.id ?? null) !== (initialAnswerImage?.id ?? null);
  const dirty =
    question.trim() !== initialQuestion ||
    answer.trim() !== initialAnswer ||
    questionImageChanged ||
    answerImageChanged;
  // Pergunta: texto, imagem ou os dois.
  const hasQuestion = question.trim() !== "" || questionImage !== null;

  useEffect(() => {
    const el = questionRef.current;
    if (!el) return;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  }, []);

  function submit() {
    if (!hasQuestion || busy) return;
    onSave({
      question: question.trim(),
      answer: answer.trim(),
      ...(questionImageChanged ? { questionImageId: questionImage?.id ?? null } : {}),
      ...(answerImageChanged ? { answerImageId: answerImage?.id ?? null } : {}),
    });
  }

  return (
    <div
      role="group"
      aria-label={t("editCard")}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !saving) {
          e.preventDefault();
          e.stopPropagation();
          onCancel();
        }
      }}
      className="flex flex-col gap-3 p-4 bg-bg"
    >
      <CardSideField
        inputId={`${id}-q`}
        label={tUi("question")}
        imageAlt={tUi("questionImage")}
        image={questionImage}
        onImageChange={setQuestionImage}
        onBusyChange={(b) => setUploading((u) => ({ ...u, question: b }))}
        disabled={saving}
      >
        <textarea
          id={`${id}-q`}
          ref={questionRef}
          rows={2}
          maxLength={4000}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          className={cardTextareaClass}
        />
      </CardSideField>
      <CardSideField
        inputId={`${id}-a`}
        label={tUi("answer")}
        imageAlt={tUi("answerImage")}
        image={answerImage}
        onImageChange={setAnswerImage}
        onBusyChange={(b) => setUploading((u) => ({ ...u, answer: b }))}
        disabled={saving}
      >
        <textarea
          id={`${id}-a`}
          rows={3}
          maxLength={8000}
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          className={cardTextareaClass}
        />
      </CardSideField>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="danger"
          size="sm"
          onClick={onDelete}
          iconLeft={<Trash2 strokeWidth={1.75} className="size-[18px]" />}
          className="mr-auto"
        >
          {t("deleteCard")}
        </Button>
        <Button variant="ghost" size="sm" onClick={onCancel} disabled={saving}>
          {tCommon("cancel")}
        </Button>
        <Button
          variant="primary"
          size="sm"
          onClick={submit}
          disabled={!dirty || !hasQuestion || busy || saving}
          loading={saving}
          loadingText={tCommon("saving")}
        >
          {tCommon("save")}
        </Button>
      </div>
    </div>
  );
}
