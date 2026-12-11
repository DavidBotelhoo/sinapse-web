import { Mic } from "lucide-react";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { useTranslations } from "next-intl";

/**
 * Atalho para o Oral na tela Estudar. No celular a barra inferior já tem os cinco itens, então é
 * por aqui (e pela sidebar no desktop) que se chega ao /oral.
 */
export function OralBanner() {
  const t = useTranslations("oral");
  return (
    <section
      aria-labelledby="estudar-oral"
      className={
        "grid grid-cols-[48px_minmax(0,1fr)] items-center gap-x-4 gap-y-3 p-6 rounded-lg border border-line bg-surface " +
        "md:flex md:flex-wrap md:gap-5"
      }
    >
      <span aria-hidden className="grid place-items-center size-12 rounded-full bg-primary-soft text-on-primary-soft [&_svg]:size-6">
        <Mic strokeWidth={1.75} />
      </span>
      <div className="contents md:flex md:flex-col md:gap-[2px] md:flex-[1_1_260px] md:min-w-0">
        <h2 id="estudar-oral" className="m-0 font-display font-semibold text-[18px] leading-6 text-ink">
          {t("bannerTitle")}
        </h2>
        <p className="m-0 col-span-2 text-ink-muted">{t("bannerBody")}</p>
      </div>
      <ButtonLink href="/oral" variant="secondary" className="col-span-2 max-md:w-full">
        {t("bannerAction")}
      </ButtonLink>
    </section>
  );
}
