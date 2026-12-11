"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { useTranslations } from "next-intl";

/*
 * O prompt (decks.importPrompt, nos três idiomas) pede à IA o arquivo no formato que a importação
 * lê (`sinapse-api`, `PatternPairExtractor`): o marcador da pergunta ("P:", "Pregunta:",
 * "Question:") abre o card, o da resposta ("R:", "Respuesta:", "Answer:") abre a resposta, e as
 * linhas de baixo continuam a resposta (viram parágrafos no card). Ao mudar o formato aceito pela
 * API, atualize os três textos.
 */

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return;
  } catch {
    // Sem a API (fora de HTTPS) ou permissão negada: tenta o jeito antigo.
  }
  const el = document.createElement("textarea");
  el.value = text;
  el.setAttribute("readonly", "");
  el.style.position = "fixed";
  el.style.opacity = "0";
  document.body.appendChild(el);
  el.select();
  const ok = document.execCommand("copy");
  el.remove();
  if (!ok) throw new Error("copy failed");
}

/**
 * Conteúdo do card acima de "Arquivo": ainda não lemos resumos, mas a IA da pessoa monta o
 * arquivo. O título e a moldura vêm do card da página (`Section` em `flashcards/novo`).
 * O Oral (`oral/novo`) passa o próprio prompt e os próprios textos.
 */
export function ImportPromptNotice({
  className,
  prompt: promptOverride,
  intro,
  outro,
}: {
  className?: string;
  prompt?: string;
  intro?: string;
  outro?: string;
}) {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const t = useTranslations("decks");
  const prompt = promptOverride ?? t("importPrompt");

  useEffect(() => () => clearTimeout(timer.current), []);

  async function onCopy() {
    try {
      await copyText(prompt);
      setStatus("copied");
    } catch {
      setStatus("error");
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus("idle"), 2500);
  }

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <p className="m-0 font-sans text-body text-ink-muted">
        {intro ?? t("promptIntro")}
      </p>

      <div className="flex flex-col rounded-md border border-line bg-bg">
        <pre
          tabIndex={0}
          aria-label={t("promptLabel")}
          className="m-0 max-h-40 overflow-y-auto overscroll-contain px-3 py-[10px] font-sans text-[13px] leading-[18px] text-ink-muted whitespace-pre-wrap break-words [scrollbar-width:thin]"
        >
          {prompt}
        </pre>
        <div className="flex items-center justify-between gap-3 px-2 py-2 border-t border-line">
          <span aria-live="polite" className="pl-1 font-sans font-medium text-[12px] leading-4 text-ink-muted">
            {status === "copied"
              ? t("promptCopied")
              : status === "error"
                ? t("copyFailed")
                : null}
          </span>
          <Button
            variant="secondary"
            size="sm"
            onClick={onCopy}
            iconLeft={status === "copied" ? <Check strokeWidth={1.75} /> : <Copy strokeWidth={1.75} />}
          >
            {status === "copied" ? t("copied") : t("copyPrompt")}
          </Button>
        </div>
      </div>

      <p className="m-0 font-sans font-medium text-[14px] leading-5 text-ink">
        {outro ?? t("promptOutro")}
      </p>
    </div>
  );
}
