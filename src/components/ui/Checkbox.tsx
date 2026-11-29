"use client";

import { forwardRef, type InputHTMLAttributes, type ReactNode } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/cn";

export type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label: ReactNode;
};

/**
 * Caixa de marcar de formulário ("Manter conectado"). O quadradinho é o mesmo `sn-check` dos
 * tiles e linhas selecionáveis (SelectCheck): 18px, borda `line-strong`, `primary` quando marcada.
 * Por baixo há um <input type="checkbox"> de verdade: funciona com `register` do react-hook-form,
 * com Espaço e com leitor de tela. O rótulo inteiro é clicável e tem 44px de altura (alvo de toque).
 */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, className, disabled, ...rest },
  ref,
) {
  return (
    <label
      className={cn(
        "group inline-flex items-center gap-[10px] min-h-control select-none",
        "font-sans font-medium text-[13px] leading-[18px] text-ink",
        disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer",
        className,
      )}
    >
      <input ref={ref} type="checkbox" disabled={disabled} className="peer sr-only" {...rest} />
      <span
        aria-hidden
        className={cn(
          "grid place-items-center size-[18px] shrink-0 rounded-[5px] border-[1.5px] border-line-strong text-transparent",
          "transition-[background-color,border-color] duration-(--dur-fast) motion-reduce:transition-none",
          "group-hover:border-ink-muted",
          "peer-checked:bg-primary peer-checked:border-primary peer-checked:text-on-primary",
          // O input fica escondido: o foco do teclado aparece no quadradinho.
          "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus",
        )}
      >
        <Check strokeWidth={3} className="size-3" />
      </span>
      {label}
    </label>
  );
});
