import type { Metadata } from "next";
import { StatusPage } from "@/components/app/StatusPage";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("errors");
  return { title: t("notFoundMeta") };
}

/** 404 de qualquer rota, no lugar da página padrão do Next (em inglês). */
export default async function NotFound() {
  const t = await getTranslations("errors");
  return (
    <StatusPage
      title={t("notFoundTitle")}
      body={t("notFoundBody")}
      actions={<ButtonLink href="/inicio">{t("goHome")}</ButtonLink>}
    />
  );
}
