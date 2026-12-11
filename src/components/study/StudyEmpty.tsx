import { Layers, Users } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { useTranslations } from "next-intl";

/** /estudar sem flashcards salvos (tela 09). */
export function StudyEmpty() {
  const t = useTranslations("study");
  return (
    <div className="grid gap-7 md:gap-8 max-md:min-h-[calc(100dvh-var(--spacing-bottom-nav)-11rem)] max-md:grid-rows-[auto_1fr]">
      <header className="grid gap-1">
        <h1 className="m-0 font-display text-title-1 text-ink">{t("title")}</h1>
        <p className="m-0 text-ink-muted max-md:hidden">{t("subtitle")}</p>
      </header>
      <section className="grid place-items-center md:min-h-[560px] md:rounded-xl md:border md:border-line md:bg-surface">
        <EmptyState
          title={t("emptyTitle")}
          body={t("emptyBody")}
          primaryAction={
            <ButtonLink href="/flashcards" variant="primary" iconLeft={<Layers aria-hidden strokeWidth={1.75} />}>
              {t("goToFlashcards")}
            </ButtonLink>
          }
          secondaryAction={
            <ButtonLink href="/comunidade" variant="secondary" iconLeft={<Users aria-hidden strokeWidth={1.75} />}>
              {t("exploreCommunity")}
            </ButtonLink>
          }
        />
      </section>
    </div>
  );
}
