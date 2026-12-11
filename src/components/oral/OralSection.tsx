import type { ReactNode } from "react";

/** Card de etapa (cd-card + cd-step), o mesmo da tela Criar deck. */
export function OralSection({
  step,
  icon,
  title,
  right,
  children,
}: {
  step?: string;
  icon?: ReactNode;
  title: string;
  right?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 md:gap-5 p-5 md:p-6 rounded-xl border border-line bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-[10px]">
          {step || icon ? (
            <span
              aria-hidden
              className="grid place-items-center size-[26px] shrink-0 rounded-full bg-primary-soft text-on-primary-soft font-sans font-bold text-[13px] leading-none [&_svg]:size-[14px]"
            >
              {step ?? icon}
            </span>
          ) : null}
          <h2 className="m-0 font-display font-semibold text-[20px] leading-[26px] text-ink">{title}</h2>
        </div>
        {right}
      </div>
      {children}
    </section>
  );
}

/** Voltar (link pequeno acima do título), como em Criar deck. */
export const backLinkClass =
  "inline-flex items-center gap-1 h-control-sm px-3 -ml-3 self-start rounded-md text-ink-muted font-sans font-semibold text-[14px] leading-none no-underline hover:bg-surface-2 hover:text-ink [&_svg]:size-[18px]";
