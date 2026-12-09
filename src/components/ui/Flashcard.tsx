"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Sparkles } from "lucide-react";
import { Tag } from "./Tag";
import { CardImageButton, CardImageThumb, ImageLightbox, type CardImageData } from "./CardImage";
import { cn } from "@/lib/cn";
import { useTranslations } from "next-intl";

/** Acima disso o texto vira Figtree `body-lg` para não virar um muro (README do Flashcard). */
export const LONG_TEXT_CHARS = 110;

function isLong(node: ReactNode, force?: boolean) {
  if (force !== undefined) return force;
  // Mais de um parágrafo também pede o texto corrido: Bricolage 24px em várias linhas vira muro.
  return typeof node === "string" && (node.length > LONG_TEXT_CHARS || node.includes("\n"));
}

/**
 * Mostra o texto do card como foi escrito: cada quebra de linha do arquivo importado vira um
 * parágrafo (a API junta as linhas da resposta com "\n"). Fora de string, renderiza como veio.
 */
function CardText({ children, className }: { children: ReactNode; className?: string }) {
  if (typeof children !== "string" || !children.includes("\n")) {
    return <p className={cn("m-0 whitespace-pre-line", className)}>{children}</p>;
  }
  const paragraphs = children.split(/\n+/).map((p) => p.trim()).filter(Boolean);
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {paragraphs.map((p, i) => (
        <p key={i} className="m-0">
          {p}
        </p>
      ))}
    </div>
  );
}

/**
 * Área do texto que rola quando ele passa da altura do card. O `my-auto` centraliza o texto
 * curto sem cortar o começo do longo (com `items-center` o topo sumiria fora da rolagem).
 */
function ScrollArea({ children }: { children: ReactNode }) {
  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-y-auto overscroll-contain -mr-3 pr-3 [scrollbar-width:thin]">
      <div className="my-auto">{children}</div>
    </div>
  );
}

export type FlashcardProps = {
  question: ReactNode;
  answer: ReactNode;
  /** Imagem da pergunta: embaixo do texto na frente e em miniatura no verso. */
  questionImage?: CardImageData | null;
  /** Imagem da resposta: embaixo do texto da resposta. */
  answerImage?: CardImageData | null;
  subject?: string;
  year?: string;
  flipped: boolean;
  onFlip: () => void;
  /** Força o estilo de texto longo na resposta. Sem isso, decide pelo tamanho do texto. */
  longAnswer?: boolean;
  /** Foca o card ao montar (o próximo card da sessão). */
  autoFocus?: boolean;
  className?: string;
  /** Altura mínima do card (padrão `min-h-80`). */
  innerClassName?: string;
  /**
   * Altura máxima de cada face (padrão `max-h-[70dvh]`). Passou disso, o texto rola dentro do
   * card e o resto (meta, dica, pergunta repetida) fica no lugar.
   */
  faceMaxClassName?: string;
};

export function Flashcard({
  question,
  answer,
  questionImage,
  answerImage,
  subject,
  year,
  flipped,
  onFlip,
  longAnswer,
  autoFocus,
  className,
  innerClassName,
  faceMaxClassName = "max-h-[70dvh]",
}: FlashcardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const t = useTranslations("ui");
  // Imagem ampliada (opção B): abre por cima, sem virar o card.
  const [zoomed, setZoomed] = useState<"question" | "answer" | null>(null);
  const zoomedImage = zoomed === "question" ? questionImage : zoomed === "answer" ? answerImage : null;
  const hasQuestionText = !(typeof question === "string" && question.trim() === "");
  const hasAnswerText = !(typeof answer === "string" && answer.trim() === "");

  useEffect(() => {
    if (autoFocus) ref.current?.focus({ preventScroll: true });
  }, [autoFocus]);

  useEffect(() => {
    if (flipped) ref.current?.focus({ preventScroll: true });
  }, [flipped]);

  function onKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      if (!e.repeat) onFlip();
    }
  }

  const meta = [subject, year].filter(Boolean).join(" · ");
  const textBase = "text-ink text-pretty";
  const textShort = "font-display font-semibold text-card-question";
  const textLong = "font-sans font-normal text-body-lg";

  return (
    <div
      ref={ref}
      role="button"
      tabIndex={0}
      aria-label={flipped ? t("flashcardBack") : t("flashcardFront")}
      aria-pressed={flipped}
      onClick={onFlip}
      onKeyDown={onKeyDown}
      data-flipped={flipped}
      className={cn("group relative cursor-pointer select-none rounded-xl [perspective:1600px]", className)}
    >
      <div
        className={cn(
          "relative grid h-full min-h-80 transition-transform duration-(--dur-slow) ease-out",
          "[transform-style:preserve-3d]",
          "group-data-[flipped=true]:[transform:rotateY(180deg)] motion-reduce:transform-none!",
          innerClassName,
        )}
      >
        <Face side="front" flipped={flipped} className={faceMaxClassName}>
          <div className="flex items-center justify-between gap-2 font-sans font-semibold text-[13px] leading-[18px] text-ink-muted">
            <span>{meta}</span>
            <Tag>{t("question")}</Tag>
          </div>
          <ScrollArea>
            <div className="flex flex-col gap-4">
              {hasQuestionText ? (
                <CardText className={cn(textBase, isLong(question) ? textLong : textShort)}>{question}</CardText>
              ) : null}
              {questionImage ? (
                <CardImageButton
                  image={questionImage}
                  alt={t("questionImage")}
                  onOpen={() => setZoomed("question")}
                />
              ) : null}
            </div>
          </ScrollArea>
          <p className="m-0 text-center font-sans font-medium text-[12px] leading-4 text-ink-muted">
            <span className="[@media(hover:none)]:hidden">
              {t("thinkClick")}
            </span>
            <span className="hidden [@media(hover:none)]:inline">
              {t("thinkTap")}
            </span>
          </p>
        </Face>
        <Face side="back" flipped={flipped} className={faceMaxClassName}>
          <div className="flex items-center justify-between gap-2 font-sans font-semibold text-[13px] leading-[18px] text-ink-muted">
            <span className="inline-flex items-center gap-[6px] text-primary [&_svg]:size-4">
              <Sparkles aria-hidden strokeWidth={1.75} />
              {t("answer")}
            </span>
            {meta ? <span>{meta}</span> : null}
          </div>
          <div className="flex items-center gap-3 pb-4 border-b border-line shrink-0">
            {questionImage ? (
              <CardImageThumb
                image={questionImage}
                alt={t("questionImage")}
                onOpen={() => setZoomed("question")}
              />
            ) : null}
            <p className="m-0 font-sans font-medium text-[14px] leading-5 text-ink-muted line-clamp-3">
              {hasQuestionText ? question : t("questionImage")}
            </p>
          </div>
          {/* Sempre no DOM: a altura do card não muda ao virar. */}
          <ScrollArea>
            <div className="flex flex-col gap-4">
              {hasAnswerText ? (
                <CardText className={cn(textBase, isLong(answer, longAnswer) ? textLong : textShort)}>
                  {answer}
                </CardText>
              ) : null}
              {answerImage ? (
                <CardImageButton
                  image={answerImage}
                  alt={t("answerImage")}
                  onOpen={() => setZoomed("answer")}
                />
              ) : null}
            </div>
          </ScrollArea>
        </Face>
      </div>
      <span className="sr-only" aria-live="polite">
        {flipped ? (hasAnswerText ? answer : answerImage ? t("answerImage") : null) : null}
      </span>
      <ImageLightbox
        image={zoomedImage ?? null}
        alt={zoomed === "answer" ? t("answerImage") : t("questionImage")}
        onClose={() => setZoomed(null)}
      />
    </div>
  );
}

function Face({
  side,
  flipped,
  className,
  children,
}: {
  side: "front" | "back";
  flipped: boolean;
  className?: string;
  children: ReactNode;
}) {
  const isBack = side === "back";
  const visible = isBack ? flipped : !flipped;
  return (
    <div
      aria-hidden={!visible}
      // A face escondida sai do foco e dos cliques (a imagem dela não pode ser ampliada por trás).
      inert={!visible}
      className={cn(
        "col-start-1 row-start-1 min-h-0 flex flex-col gap-4 p-6 md:p-8 rounded-xl border border-line bg-surface shadow-md",
        "[backface-visibility:hidden]",
        isBack && "[transform:rotateY(180deg)]",
        // Movimento reduzido: sem giro, as faces trocam por opacidade.
        "motion-reduce:[backface-visibility:visible] motion-reduce:transition-opacity motion-reduce:duration-(--dur-base) motion-reduce:ease-linear",
        isBack && "motion-reduce:[transform:none]",
        visible ? "motion-reduce:opacity-100" : "motion-reduce:opacity-0",
        className,
      )}
    >
      {children}
    </div>
  );
}

export type SessionBarProps = {
  position: string;
  progress: number;
  timeLabel?: string;
  onExit?: () => void;
  className?: string;
};

export function SessionBar({ position, progress, timeLabel, onExit, className }: SessionBarProps) {
  const t = useTranslations("ui");
  return (
    <div
      className={cn(
        "flex items-center gap-3 font-sans font-semibold text-[13px] leading-[18px] text-ink-muted",
        className,
      )}
    >
      {onExit ? (
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1 h-control-sm px-3 rounded-sm bg-transparent text-ink-muted hover:text-ink hover:bg-surface-2 cursor-pointer"
        >
          {t("exit")}
        </button>
      ) : null}
      <span className="tabular-nums">{position}</span>
      <div className="relative flex-1 h-[6px] rounded-sm bg-surface-2 overflow-hidden" aria-hidden>
        <span
          style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
          className="block h-full rounded-[inherit] bg-primary transition-[width] duration-(--dur-slow) ease-out"
        />
      </div>
      {timeLabel ? <span className="tabular-nums">{timeLabel}</span> : null}
    </div>
  );
}
