import { Mic } from "lucide-react";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { useTranslations } from "next-intl";

/**
 * Atalho para o Oral no fim da tela Estudar, só no desktop: no celular, quem leva ao /oral são as
 * abas no topo (StudyTabs).
 */
export function OralBanner() {
  const t = useTranslations("oral");
  return (
    <section
      aria-labelledby="estudar-oral"
      className="hidden md:flex flex-wrap items-center gap-5 p-6 rounded-lg border border-line bg-surface"
    >
      <span aria-hidden className="grid place-items-center size-12 rounded-full bg-primary-soft text-on-primary-soft [&_svg]:size-6">
        <Mic strokeWidth={1.75} />
      </span>
      <div className="flex flex-col gap-[2px] flex-[1_1_260px] min-w-0">
        <h2 id="estudar-oral" className="m-0 font-display font-semibold text-[18px] leading-6 text-ink">
          {t("bannerTitle")}
        </h2>
        <p className="m-0 text-ink-muted">{t("bannerBody")}</p>
      </div>
      <ButtonLink href="/oral" variant="secondary">
        {t("bannerAction")}
      </ButtonLink>
    </section>
  );
}
