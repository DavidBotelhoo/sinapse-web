"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

/**
 * Prompt para a pessoa pedir a uma IA o arquivo no formato que a importação lê
 * (`sinapse-api`, `PatternPairExtractor`): "P:" abre a pergunta, "R:" abre a resposta, e as
 * linhas de baixo continuam a resposta (viram parágrafos no card). Ao mudar o formato aceito
 * pela API, atualize este texto.
 */
export const IMPORT_PROMPT = `Transforme o meu resumo (abaixo) em flashcards para estudo.

Formato, seguido à risca:
- Cada card começa com uma linha "P: " com a pergunta, em uma linha só.
- Na linha seguinte, "R: " com a resposta. Se ela tiver mais de um parágrafo ou uma lista, continue nas linhas de baixo, sem repetir "R:". Numere listas como 1), 2), 3).
- Deixe uma linha em branco entre um card e outro.
- Nada fora dos cards: sem título, introdução ou comentários. Sem markdown (nada de **, # ou tabelas).

Conteúdo:
- Um conceito por card, com pergunta clara e resposta direta.
- Use só o que está no resumo e cubra todos os pontos importantes.

Entregue como arquivo PDF. Se não puder gerar arquivo, mostre só o texto, para eu colar num documento e salvar em PDF.

Meu resumo:
[cole ou anexe seu resumo aqui]`;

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
 */
export function ImportPromptNotice({ className }: { className?: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function onCopy() {
    try {
      await copyText(IMPORT_PROMPT);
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
        Mas você pode pedir para a sua IA preferida montar o arquivo certo para o deck. Copie o prompt abaixo e
        mande junto com o seu resumo.
      </p>

      <div className="flex flex-col rounded-md border border-line bg-bg">
        <pre
          tabIndex={0}
          aria-label="Prompt para a IA"
          className="m-0 max-h-40 overflow-y-auto overscroll-contain px-3 py-[10px] font-sans text-[13px] leading-[18px] text-ink-muted whitespace-pre-wrap break-words [scrollbar-width:thin]"
        >
          {IMPORT_PROMPT}
        </pre>
        <div className="flex items-center justify-between gap-3 px-2 py-2 border-t border-line">
          <span aria-live="polite" className="pl-1 font-sans font-medium text-[12px] leading-4 text-ink-muted">
            {status === "copied"
              ? "Prompt copiado."
              : status === "error"
                ? "Não foi possível copiar. Selecione o texto acima e copie."
                : null}
          </span>
          <Button
            variant="secondary"
            size="sm"
            onClick={onCopy}
            iconLeft={status === "copied" ? <Check strokeWidth={1.75} /> : <Copy strokeWidth={1.75} />}
          >
            {status === "copied" ? "Copiado" : "Copiar prompt"}
          </Button>
        </div>
      </div>

      <p className="m-0 font-sans font-medium text-[14px] leading-5 text-ink">
        Depois é só enviar aqui embaixo o arquivo que ela criar.
      </p>
    </div>
  );
}
