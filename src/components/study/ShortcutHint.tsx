import { Kbd } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { useTranslations } from "next-intl";

/** "Espaço vira o card · 1 2 3 4 avaliam e passam para o próximo" (ss-keys). Some no toque e no celular. */
export function ShortcutHint({ className }: { className?: string }) {
  const t = useTranslations("study");
  return (
    <p
      className={cn(
        "m-0 text-center font-sans font-medium text-[13px] leading-[18px] text-ink-muted",
        "max-md:hidden [@media(hover:none)]:hidden [&_span_span]:mx-[2px]",
        className,
      )}
    >
      <span className="sr-only">{t("shortcutsSr")}</span>
      <span aria-hidden>
        <Kbd>{t("spaceKey")}</Kbd> {t("shortcutFlip")} · <Kbd>1</Kbd> <Kbd>2</Kbd> <Kbd>3</Kbd> <Kbd>4</Kbd> {t("shortcutRate")}
      </span>
    </p>
  );
}
