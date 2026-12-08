"use client";

import { useEffect } from "react";
import { StatusPage } from "@/components/app/StatusPage";
import { Button } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { useTranslations } from "next-intl";

/** Erro inesperado ao renderizar uma tela. `retry` busca os dados de novo e renderiza outra vez. */
export default function ErrorPage({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const t = useTranslations("errors");
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatusPage
      title={t("errorTitle")}
      body={t("errorBody")}
      actions={
        <>
          <ButtonLink href="/inicio" variant="secondary">
            {t("goHome")}
          </ButtonLink>
          <Button onClick={() => retry()}>{t("tryAgain")}</Button>
        </>
      }
    />
  );
}
