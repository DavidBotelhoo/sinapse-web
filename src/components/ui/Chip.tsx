"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { useTranslations } from "next-intl";

export type ChipProps = {
  selected?: boolean;
  role?: "radio" | "button";
  children: ReactNode;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "role" | "children">;

const base =
  "inline-flex items-center gap-[6px] h-control-sm px-[14px] border rounded-full " +
  "font-sans font-semibold text-[14px] leading-none whitespace-nowrap cursor-pointer " +
  "transition-colors duration-(--dur-fast) ease-out [&_svg]:size-4";

// Fundo, borda e texto ficam só em um dos dois: o cn() não resolve classes que conflitam.
const off = "bg-surface border-line-strong text-ink hover:bg-surface-2";
const on = "bg-primary-soft border-primary text-on-primary-soft";

export function Chip({ selected = false, role = "button", children, className, type = "button", ...rest }: ChipProps) {
  const ariaProps =
    role === "radio" ? { role, "aria-checked": selected } : { "aria-pressed": selected };
  return (
    <button type={type} className={cn(base, selected ? on : off, className)} {...ariaProps} {...rest}>
      {selected ? <Check aria-hidden strokeWidth={1.75} /> : null}
      {children}
    </button>
  );
}

export type RemovableChipProps = {
  children: ReactNode;
  onRemove: () => void;
  removeLabel?: string;
  className?: string;
};

export function RemovableChip({ children, onRemove, removeLabel, className }: RemovableChipProps) {
  const t = useTranslations("ui");
  return (
    <span
      className={cn(
        "inline-flex items-center gap-[6px] h-control-sm pl-[14px] pr-[6px] border border-primary rounded-full",
        "bg-primary-soft text-on-primary-soft font-sans font-semibold text-[14px] leading-none whitespace-nowrap",
        className,
      )}
    >
      {children}
      <button
        type="button"
        aria-label={removeLabel ?? t("clear")}
        onClick={onRemove}
        className="grid place-items-center size-6 rounded-full bg-transparent text-current cursor-pointer hover:bg-surface [&_svg]:size-[14px]"
      >
        <X aria-hidden strokeWidth={1.75} />
      </button>
    </span>
  );
}

export function Chips({ children, className, label, group }: { children: ReactNode; className?: string; label?: string; group?: "radio" | "checkbox" }) {
  const groupProps =
    group === "radio"
      ? { role: "radiogroup", "aria-label": label }
      : group === "checkbox"
        ? { role: "group", "aria-label": label }
        : undefined;
  return (
    <div className={cn("flex flex-wrap gap-2", className)} {...groupProps}>
      {children}
    </div>
  );
}
