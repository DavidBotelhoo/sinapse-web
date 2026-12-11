import Link from "next/link";
import { Layers, Mic } from "lucide-react";
import { cn } from "@/lib/cn";
import { useTranslations } from "next-intl";

const TABS = [
  { value: "flashcards", href: "/estudar", icon: Layers },
  { value: "oral", href: "/oral", icon: Mic },
] as const;

/**
 * As duas formas de estudar, só no celular: a barra inferior já tem os cinco itens, então o Oral
 * mora dentro de Estudar. No desktop, os dois estão na sidebar. São links (cada aba é uma rota).
 */
export function StudyTabs({ current }: { current: (typeof TABS)[number]["value"] }) {
  const t = useTranslations("nav");
  return (
    <nav aria-label={t("studyModes")} className="md:hidden flex gap-1 p-1 rounded-md bg-surface-2">
      {TABS.map(({ value, href, icon: Icon }) => {
        const active = value === current;
        return (
          <Link
            key={value}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex-1 inline-flex items-center justify-center gap-2 h-control px-[14px] rounded-sm no-underline",
              "font-sans font-semibold text-[14px] leading-none whitespace-nowrap [&_svg]:size-[18px]",
              "transition-[background-color,color,box-shadow] duration-(--dur-fast) ease-out",
              active ? "bg-surface text-ink shadow-sm" : "bg-transparent text-ink-muted hover:text-ink",
            )}
          >
            <Icon aria-hidden strokeWidth={1.75} />
            {t(value)}
          </Link>
        );
      })}
    </nav>
  );
}
