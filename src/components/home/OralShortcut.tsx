import Link from "next/link";
import { ChevronRight, Mic } from "lucide-react";
import { useTranslations } from "next-intl";

/** Atalho para o Oral no Início, só no celular: no desktop ele está na sidebar. */
export function OralShortcut() {
  const t = useTranslations("home");
  return (
    <Link
      href="/oral"
      className="md:hidden flex items-center gap-3 px-4 py-3 rounded-lg border border-line bg-surface no-underline text-ink hover:bg-surface-2"
    >
      <span
        aria-hidden
        className="grid place-items-center shrink-0 size-8 rounded-sm bg-primary-soft text-on-primary-soft [&_svg]:size-[18px]"
      >
        <Mic strokeWidth={1.75} />
      </span>
      <span className="flex-1 min-w-0 font-sans font-semibold text-[15px] leading-5">{t("oralShortcut")}</span>
      <ChevronRight aria-hidden strokeWidth={1.75} className="shrink-0 size-5 text-ink-muted" />
    </Link>
  );
}
