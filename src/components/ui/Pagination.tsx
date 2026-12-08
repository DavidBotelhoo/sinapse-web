"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./Button";
import { cn } from "@/lib/cn";
import { useTranslations } from "next-intl";

/**
 * As páginas que aparecem: todas até 7; acima disso a primeira, a última, a atual com as
 * vizinhas e "…" nos buracos (sempre 7 posições, para os botões não pularem de lugar).
 */
export function pageItems(page: number, total: number): Array<number | "gap"> {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  if (page <= 4) return [1, 2, 3, 4, 5, "gap", total];
  if (page >= total - 3) return [1, "gap", total - 4, total - 3, total - 2, total - 1, total];
  return [1, "gap", page - 1, page, page + 1, "gap", total];
}

export type PaginationProps = {
  /** Página atual, a partir de 1. */
  page: number;
  total: number;
  onChange: (page: number) => void;
  disabled?: boolean;
  className?: string;
};

/** Anterior, os números das páginas e Próxima (no celular, "2 de 9"). Some com uma página só. */
export function Pagination({ page, total, onChange, disabled, className }: PaginationProps) {
  const t = useTranslations("ui");
  if (total <= 1) return null;
  return (
    <nav aria-label={t("pagination")} className={cn("flex items-center justify-center gap-1", className)}>
      <Button
        variant="ghost"
        size="sm"
        iconOnly
        aria-label={t("previousPage")}
        onClick={() => onChange(page - 1)}
        disabled={disabled || page <= 1}
      >
        <ChevronLeft strokeWidth={1.75} className="size-5" />
      </Button>
      {/* No celular os números não cabem: fica "2 de 9" entre as setas. */}
      <span className="sm:hidden px-2 font-sans font-semibold text-[14px] leading-5 text-ink tabular-nums">
        {t("pageOf", { page, total })}
      </span>
      {pageItems(page, total).map((item, i) =>
        item === "gap" ? (
          <span key={`gap-${i}`} aria-hidden className="max-sm:hidden w-6 text-center font-sans text-[14px] text-ink-faint">
            …
          </span>
        ) : (
          <Button
            key={item}
            variant={item === page ? "secondary" : "ghost"}
            size="sm"
            iconOnly
            aria-label={t("pageN", { n: item })}
            aria-current={item === page ? "page" : undefined}
            onClick={() => onChange(item)}
            disabled={disabled}
            className="max-sm:hidden tabular-nums"
          >
            {item}
          </Button>
        ),
      )}
      <Button
        variant="ghost"
        size="sm"
        iconOnly
        aria-label={t("nextPage")}
        onClick={() => onChange(page + 1)}
        disabled={disabled || page >= total}
      >
        <ChevronRight strokeWidth={1.75} className="size-5" />
      </Button>
    </nav>
  );
}
