"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import { CardImageThumb, ImageLightbox, type CardImageData } from "@/components/ui/CardImage";
import { StatusPill } from "./StatusPill";
import type { CardItem } from "@/lib/api/cards";
import { cn } from "@/lib/cn";
import { useTranslations } from "next-intl";

export type CardRowProps = {
  index: number;
  card: Pick<CardItem, "question" | "answer"> &
    Partial<Pick<CardItem, "status" | "dueInDays">> & {
      questionImage?: CardImageData | null;
      answerImage?: CardImageData | null;
    };
  showAnswers: boolean;
  canEdit?: boolean;
  onEdit?: () => void;
  /** id do botão de editar, para o foco voltar a ele quando a edição fecha. */
  editButtonId?: string;
  className?: string;
};

/**
 * Uma linha da lista de cards (dk-row). Desktop: número, pergunta, resposta, situação e editar.
 * Celular: situação, pergunta e resposta empilhadas. Na prévia da Comunidade não há situação.
 */
export function CardRow({ index, card, showAnswers, canEdit, onEdit, editButtonId, className }: CardRowProps) {
  const t = useTranslations("decks");
  const tUi = useTranslations("ui");
  const status = card.status;
  const [zoomed, setZoomed] = useState<"question" | "answer" | null>(null);
  const zoomedImage =
    zoomed === "question" ? card.questionImage : zoomed === "answer" ? card.answerImage : null;
  return (
    <div
      className={cn(
        "grid items-start gap-x-3 gap-y-[6px] p-[14px] md:gap-4 md:px-4",
        // As colunas de situação e editar ficam mesmo vazias (prévia): pergunta e resposta alinham como na tela 23.
        "grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[32px_minmax(0,1fr)_minmax(0,1fr)_112px_36px]",
        className,
      )}
    >
      <span
        aria-hidden
        className="max-md:hidden md:col-start-1 md:row-start-1 font-sans font-bold text-[12px] leading-5 tabular-nums text-ink-faint"
      >
        {String(index).padStart(2, "0")}
      </span>

      {status ? (
        <span className="col-start-1 row-start-1 md:col-start-4 justify-self-start">
          <StatusPill kind="card" status={status} dueInDays={card.dueInDays ?? null} />
        </span>
      ) : null}

      <span
        className={cn(
          "col-start-1 md:col-start-2 md:row-start-1 flex items-start gap-3 font-sans font-semibold text-[15px] leading-[22px] text-ink",
          status ? "row-start-2" : "row-start-1",
        )}
      >
        {card.questionImage ? (
          <CardImageThumb
            image={card.questionImage}
            alt={tUi("questionImage")}
            onOpen={() => setZoomed("question")}
          />
        ) : null}
        <span className="min-w-0">{card.question.trim() ? card.question : tUi("questionImage")}</span>
      </span>

      <span
        className={cn(
          "col-span-full md:col-span-1 md:col-start-3 md:row-start-1 font-sans text-[15px] leading-[22px] text-ink-muted whitespace-pre-line",
          status ? "row-start-3" : "row-start-2",
        )}
      >
        {showAnswers ? (
          <span className="flex items-start gap-3">
            {card.answerImage ? (
              <CardImageThumb
                image={card.answerImage}
                alt={tUi("answerImage")}
                onOpen={() => setZoomed("answer")}
              />
            ) : null}
            <span className="min-w-0">{card.answer}</span>
          </span>
        ) : (
          <span aria-label={t("answerHidden")} className="inline-flex gap-1">
            <span className="inline-block h-3 w-16 rounded-sm bg-surface-2" />
            <span className="inline-block h-3 w-28 rounded-sm bg-surface-2" />
          </span>
        )}
      </span>

      {canEdit && onEdit ? (
        <button
          id={editButtonId}
          type="button"
          aria-label={t("editCard")}
          onClick={onEdit}
          className={cn(
            "col-start-2 row-start-1 row-span-2 md:row-span-1 md:col-start-5 md:-mt-[6px]",
            "grid place-items-center size-control-sm rounded-full bg-transparent text-ink-muted cursor-pointer hover:bg-surface-2 hover:text-ink [&_svg]:size-5",
          )}
        >
          <Pencil aria-hidden strokeWidth={1.75} />
        </button>
      ) : null}

      <ImageLightbox
        image={zoomedImage ?? null}
        alt={zoomed === "answer" ? tUi("answerImage") : tUi("questionImage")}
        onClose={() => setZoomed(null)}
      />
    </div>
  );
}
