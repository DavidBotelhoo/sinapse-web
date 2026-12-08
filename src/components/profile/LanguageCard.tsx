"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Chip, Chips } from "@/components/ui/Chip";
import { useCurrentUser } from "@/components/app/MeProvider";
import { useUpdateMe } from "@/lib/api/useMe";
import { syncLocaleCookie } from "@/i18n/localeCookie";
import type { LanguagePreference } from "@/i18n/config";
import { ProfileCard, ProfileStatus } from "./ProfileCard";

/** Cada idioma no próprio idioma, como de costume: quem não entende a tela acha o seu. */
const LANGUAGES: { value: Exclude<LanguagePreference, "SYSTEM">; label: string; lang: string }[] = [
  { value: "PT_BR", label: "Português (Brasil)", lang: "pt-BR" },
  { value: "ES_AR", label: "Español (Argentina)", lang: "es-AR" },
  { value: "EN", label: "English", lang: "en" },
];

/**
 * Idioma das telas, salvo na conta (PATCH /me): vale em qualquer aparelho em que a pessoa entrar.
 * "Padrão (do sistema)" segue o idioma do dispositivo.
 */
export function LanguageCard() {
  const me = useCurrentUser();
  const update = useUpdateMe();
  const router = useRouter();
  const t = useTranslations("profile");
  const [refreshing, startRefresh] = useTransition();
  const [failed, setFailed] = useState(false);
  // A escolha aparece marcada na hora; volta se a API recusar.
  const [pending, setPending] = useState<LanguagePreference | null>(null);
  const selected = pending ?? me.language;
  const busy = update.isPending || refreshing;

  function choose(value: LanguagePreference) {
    if (value === selected || busy) return;
    setFailed(false);
    setPending(value);
    update.mutate(
      { language: value },
      {
        onSuccess: (next) => {
          // Os textos vêm do servidor: com o cookie novo, a tela é montada de novo no idioma escolhido.
          if (syncLocaleCookie(next.language)) startRefresh(() => router.refresh());
          setPending(null);
        },
        onError: () => {
          setPending(null);
          setFailed(true);
        },
      },
    );
  }

  return (
    <ProfileCard titleId="pf-idioma" title={t("languageTitle")} subtitle={t("languageSubtitle")}>
      <Chips group="radio" label={t("languageTitle")}>
        <Chip role="radio" selected={selected === "SYSTEM"} aria-busy={busy} onClick={() => choose("SYSTEM")}>
          {t("languageSystem")}
        </Chip>
        {LANGUAGES.map((l) => (
          <Chip key={l.value} role="radio" selected={selected === l.value} aria-busy={busy} onClick={() => choose(l.value)}>
            <span lang={l.lang}>{l.label}</span>
          </Chip>
        ))}
      </Chips>
      {failed ? <ProfileStatus tone="danger">{t("languageSaveFailed")}</ProfileStatus> : null}
    </ProfileCard>
  );
}
