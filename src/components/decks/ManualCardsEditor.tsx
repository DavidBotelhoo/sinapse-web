"use client";

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { flushSync } from "react-dom";
import { Check, Pencil, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Tag } from "@/components/ui/Tag";
import { Pagination } from "@/components/ui/Pagination";
import { cn } from "@/lib/cn";
import type { CardImage } from "@/lib/api/cards";
import { cardTextareaClass } from "./CardEditInline";
import { CardSideField } from "./CardSideField";
import { useTranslations } from "next-intl";

export type CardDraft = {
  key: string;
  question: string;
  answer: string;
  questionImage?: CardImage | null;
  answerImage?: CardImage | null;
  /** Imagem sendo enviada em cada lado (o salvar espera). */
  uploadingQuestion?: boolean;
  uploadingAnswer?: boolean;
  /** Veio de um arquivo importado (chave do arquivo na tela). Pode ficar sem resposta, como na importação. */
  fileKey?: string;
  /** Mostrado como linha de leitura, com o botão de editar (os cards vindos de arquivo começam assim). */
  collapsed?: boolean;
  /** Tem texto, mas falta a pergunta ou a resposta (marcado ao tentar salvar). */
  invalid?: boolean;
};

let draftSeq = 0;
export function newDraft(patch?: Partial<Omit<CardDraft, "key">>): CardDraft {
  draftSeq += 1;
  return { key: `draft-${draftSeq}`, question: "", answer: "", ...patch };
}

/** Tem algo escrito ou alguma imagem (o card em branco é ignorado ao salvar). */
export function draftHasText(d: CardDraft) {
  return (
    d.question.trim() !== "" ||
    d.answer.trim() !== "" ||
    Boolean(d.questionImage || d.answerImage || d.uploadingQuestion || d.uploadingAnswer)
  );
}

const hasQuestion = (d: CardDraft) => d.question.trim() !== "" || Boolean(d.questionImage);
const hasAnswer = (d: CardDraft) => d.answer.trim() !== "" || Boolean(d.answerImage);

/**
 * Pronto para salvar: pergunta e resposta, cada uma com texto, imagem ou os dois. O card do
 * arquivo pode ficar sem resposta.
 */
export function draftComplete(d: CardDraft) {
  return hasQuestion(d) && (hasAnswer(d) || Boolean(d.fileKey));
}

/** Alguma imagem ainda subindo: o salvar espera. */
export function draftsUploading(drafts: ReadonlyArray<CardDraft>) {
  return drafts.some((d) => d.uploadingQuestion || d.uploadingAnswer);
}

/** O card no formato da API (texto e ids das imagens). */
export function draftToCard(d: CardDraft) {
  return {
    question: d.question.trim(),
    answer: d.answer.trim(),
    questionImageId: d.questionImage?.id ?? null,
    answerImageId: d.answerImage?.id ?? null,
  };
}

/** Os cards com texto pela metade ficam marcados; o primeiro deles volta (aberto) para o foco. */
export function markIncomplete(drafts: ReadonlyArray<CardDraft>) {
  const marked = drafts.map((d) => {
    const invalid = draftHasText(d) && !draftComplete(d);
    return invalid ? { ...d, invalid, collapsed: false } : { ...d, invalid };
  });
  return { marked, firstInvalid: marked.find((d) => d.invalid) };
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

/** Em que página (a partir de 1) está o card. */
export function pageOfDraft(drafts: ReadonlyArray<CardDraft>, key: string, pageSize: number) {
  const index = drafts.findIndex((d) => d.key === key);
  return index < 0 ? 1 : Math.floor(index / pageSize) + 1;
}

function focusEditButton(key: string) {
  document.querySelector<HTMLButtonElement>(`[data-draft="${key}"] [data-edit]`)?.focus();
}

export type ManualCardsEditorProps = {
  drafts: ReadonlyArray<CardDraft>;
  onChange: (drafts: CardDraft[]) => void;
  disabled?: boolean;
  /**
   * A lista rola dentro de uma altura máxima (o modal). Sem isso ela cresce com a página
   * (Criar deck).
   */
  scrollable?: boolean;
  /** Deixa remover o último card (a lista pode ficar vazia). */
  allowEmpty?: boolean;
  /** Botões ao lado de "Adicionar outro card" (Criar deck: importar arquivo). */
  actions?: ReactNode;
  /** Texto do botão de adicionar. Padrão: "Adicionar outro card". */
  addLabel?: string;
  /**
   * Mostra a lista em páginas (Criar deck, onde um arquivo traz dezenas de cards). A página é de
   * quem usa o editor, para poder levar a pessoa até um card (o incompleto, o recém-criado).
   */
  pagination?: { page: number; pageSize: number; onPageChange: (page: number) => void };
  className?: string;
};

/**
 * Vários cards escritos à mão: cada bloco tem pergunta e resposta, "Adicionar outro card" (ou
 * Ctrl/⌘ + Enter) abre mais um no fim e já põe o foco nele. Usado no modal "Adicionar mais cards"
 * e na tela Criar deck, onde a lista também traz os cards lidos dos arquivos: esses aparecem como
 * linha de leitura e abrem para editar.
 */
export function ManualCardsEditor({
  drafts,
  onChange,
  disabled,
  scrollable = true,
  allowEmpty = false,
  actions,
  addLabel,
  pagination,
  className,
}: ManualCardsEditorProps) {
  const t = useTranslations("decks");
  const tUi = useTranslations("ui");
  const id = useId();
  // Só no navegador (modal em portal; página client): dá para ler o navigator direto.
  const [isMac] = useState(() => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform));
  const listTopRef = useRef<HTMLDivElement>(null);
  // Os envios de imagem terminam depois: a alteração vai sobre a lista mais recente, não a do clique.
  const draftsRef = useRef(drafts);
  const onChangeRef = useRef(onChange);
  useLayoutEffect(() => {
    draftsRef.current = drafts;
    onChangeRef.current = onChange;
  });

  // Sem paginação, uma página com tudo. A página pedida pode ter sobrado (cards removidos): fica na última.
  const pageSize = pagination?.pageSize ?? Math.max(drafts.length, 1);
  const totalPages = Math.max(1, Math.ceil(drafts.length / pageSize));
  const page = Math.min(Math.max(pagination?.page ?? 1, 1), totalPages);
  const start = (page - 1) * pageSize;
  const visible = drafts.slice(start, start + pageSize);

  function goToPage(next: number) {
    flushSync(() => pagination?.onPageChange(next));
    listTopRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  function update(key: string, patch: Partial<Omit<CardDraft, "key">>) {
    const next = draftsRef.current.map((d) => (d.key === key ? { ...d, ...patch, invalid: false } : d));
    draftsRef.current = next;
    onChangeRef.current(next);
  }

  function setCollapsed(key: string, collapsed: boolean) {
    flushSync(() => onChange(drafts.map((d) => (d.key === key ? { ...d, collapsed } : d))));
    if (collapsed) focusEditButton(key);
    else focusDraft(key);
  }

  function add() {
    const draft = newDraft();
    flushSync(() => {
      onChange([...drafts, draft]);
      pagination?.onPageChange(Math.ceil((drafts.length + 1) / pageSize));
    });
    focusDraft(draft.key);
  }

  function remove(index: number) {
    const next = drafts.filter((_, i) => i !== index);
    const neighbor = next[Math.min(index, next.length - 1)];
    flushSync(() => {
      onChange(next);
      if (neighbor) pagination?.onPageChange(pageOfDraft(next, neighbor.key, pageSize));
    });
    if (!neighbor) return;
    if (neighbor.collapsed) focusEditButton(neighbor.key);
    else focusDraft(neighbor.key);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      if (!disabled) add();
    }
  }

  const canRemove = allowEmpty || drafts.length > 1;

  return (
    <div ref={listTopRef} className={cn("grid gap-3 scroll-mt-6", className)}>
      {drafts.length > 0 ? (
        <ol
          aria-label={t("newCardsList")}
          className={cn(
            "m-0 p-0 list-none grid gap-3",
            scrollable && "max-h-[min(52dvh,440px)] overflow-y-auto overscroll-contain",
          )}
        >
          {visible.map((draft, i) => {
            const index = start + i;
            const n = String(index + 1).padStart(2, "0");
            const qId = `${id}-${draft.key}-q`;
            const aId = `${id}-${draft.key}-a`;
            const errId = `${id}-${draft.key}-err`;
            const missingAnswer = Boolean(draft.fileKey) && !hasAnswer(draft);
            const removeButton = canRemove ? (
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
            ) : null;
            const header = (
              <div className="flex items-center gap-2 min-h-8">
                <span className="font-sans font-bold text-[13px] leading-[18px] text-ink-muted tabular-nums">
                  {t("draftLabel", { n })}
                </span>
                {draft.fileKey ? <Tag>{t("fromFile")}</Tag> : null}
                <span className="ml-auto flex items-center gap-1">
                  {draft.collapsed ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      iconOnly
                      data-edit
                      aria-label={t("editDraft", { n: index + 1 })}
                      onClick={() => setCollapsed(draft.key, false)}
                      disabled={disabled}
                      className="-my-1"
                    >
                      <Pencil strokeWidth={1.75} className="size-[18px]" />
                    </Button>
                  ) : draft.fileKey ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      iconLeft={<Check strokeWidth={1.75} className="size-[18px]" />}
                      onClick={() => setCollapsed(draft.key, true)}
                      disabled={disabled || !hasQuestion(draft)}
                      className="-my-1"
                    >
                      {t("doneEditing")}
                    </Button>
                  ) : null}
                  {removeButton}
                </span>
              </div>
            );

            if (draft.collapsed) {
              return (
                <li
                  key={draft.key}
                  data-draft={draft.key}
                  className={cn(
                    "grid gap-2 p-4 rounded-lg border",
                    missingAnswer ? "border-warning bg-warning-soft" : "border-line bg-bg",
                  )}
                >
                  {header}
                  <div className="flex items-start gap-3">
                    {draft.questionImage ? <DraftThumb image={draft.questionImage} /> : null}
                    <p className="m-0 min-w-0 font-sans font-semibold text-[15px] leading-[22px] text-ink whitespace-pre-line">
                      {draft.question.trim() ? draft.question : tUi("questionImage")}
                    </p>
                  </div>
                  {missingAnswer ? (
                    <p className="m-0 font-sans font-semibold text-[14px] leading-5 text-warning">
                      {t("noAnswerInFile")}
                    </p>
                  ) : (
                    <div className="flex items-start gap-3">
                      {draft.answerImage ? <DraftThumb image={draft.answerImage} /> : null}
                      <p className="m-0 min-w-0 font-sans text-[15px] leading-[22px] text-ink-muted whitespace-pre-line">
                        {draft.answer}
                      </p>
                    </div>
                  )}
                </li>
              );
            }

            return (
              <li
                key={draft.key}
                data-draft={draft.key}
                className={cn(
                  "grid gap-3 p-4 rounded-lg border bg-bg",
                  draft.invalid ? "border-danger" : "border-line",
                )}
              >
                {header}
                <CardSideField
                  inputId={qId}
                  label={tUi("question")}
                  imageAlt={tUi("questionImage")}
                  image={draft.questionImage}
                  onImageChange={(image) => update(draft.key, { questionImage: image })}
                  onBusyChange={(busy) => update(draft.key, { uploadingQuestion: busy })}
                  disabled={disabled}
                >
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
                    aria-invalid={(draft.invalid && !hasQuestion(draft)) || undefined}
                    aria-describedby={draft.invalid ? errId : undefined}
                    className={cn(cardTextareaClass, draft.invalid && !hasQuestion(draft) && "border-danger")}
                  />
                </CardSideField>
                <CardSideField
                  inputId={aId}
                  label={tUi("answer")}
                  imageAlt={tUi("answerImage")}
                  image={draft.answerImage}
                  onImageChange={(image) => update(draft.key, { answerImage: image })}
                  onBusyChange={(busy) => update(draft.key, { uploadingAnswer: busy })}
                  disabled={disabled}
                >
                  <textarea
                    id={aId}
                    data-field="answer"
                    rows={3}
                    maxLength={8000}
                    value={draft.answer}
                    onChange={(e) => update(draft.key, { answer: e.target.value })}
                    onKeyDown={onKeyDown}
                    disabled={disabled}
                    aria-invalid={(draft.invalid && !hasAnswer(draft)) || undefined}
                    aria-describedby={draft.invalid ? errId : undefined}
                    className={cn(cardTextareaClass, draft.invalid && !hasAnswer(draft) && "border-danger")}
                  />
                </CardSideField>
                {draft.invalid ? (
                  <p id={errId} className="m-0 font-sans font-medium text-[13px] leading-[18px] text-danger">
                    {draft.fileKey ? t("draftNoQuestion") : t("draftIncomplete")}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ol>
      ) : null}

      {totalPages > 1 ? (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <p className="m-0 font-sans font-medium text-[13px] leading-[18px] text-ink-muted tabular-nums">
            {t("cardsRange", { from: start + 1, to: start + visible.length, total: drafts.length })}
          </p>
          <Pagination page={page} total={totalPages} onChange={goToPage} disabled={disabled} />
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            iconLeft={<Plus strokeWidth={1.75} className="size-[18px]" />}
            onClick={add}
            disabled={disabled}
          >
            {addLabel ?? t("addAnother")}
          </Button>
          {actions}
        </div>
        {visible.some((d) => !d.collapsed) ? (
          <p className="hidden sm:block ml-auto m-0 font-sans font-medium text-[13px] leading-[18px] text-ink-faint">
            {t("addAnotherShortcut", { key: isMac ? "⌘" : "Ctrl" })}
          </p>
        ) : null}
      </div>
    </div>
  );
}

/** Miniatura só de leitura, na linha recolhida do card. */
function DraftThumb({ image }: { image: CardImage }) {
  return (
    <Image
      src={image.thumbUrl}
      alt=""
      width={80}
      height={80}
      unoptimized
      className="size-10 shrink-0 rounded-sm border border-line object-cover bg-surface-2"
    />
  );
}
