"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { usePersistTheme } from "@/components/app/MeProvider";
import { useLogout } from "@/lib/api/useMe";
import { ProfileCard } from "./ProfileCard";

/** Aparência: só no celular (no desktop o tema fica na sidebar). */
export function AppearanceCard() {
  const persistTheme = usePersistTheme();
  const t = useTranslations("profile");
  return (
    <ProfileCard
      titleId="pf-aparencia"
      title={t("appearanceTitle")}
      subtitle={t("appearanceSubtitle")}
      className="md:hidden"
    >
      <ThemeToggle onChange={persistTheme} />
    </ProfileCard>
  );
}

function useSignOut() {
  const router = useRouter();
  const logout = useLogout();
  return {
    pending: logout.isPending,
    signOut: () => logout.mutate(undefined, { onSettled: () => router.replace("/entrar") }),
  };
}

/** Sair da conta: card no desktop, link centralizado no celular. */
export function SignOutCard() {
  const { signOut, pending } = useSignOut();
  const t = useTranslations("profile");
  const button = (
    <Button
      variant="danger"
      onClick={signOut}
      loading={pending}
      loadingText={t("signingOut")}
      iconLeft={<LogOut aria-hidden strokeWidth={1.75} className="size-5" />}
    >
      {t("signOutTitle")}
    </Button>
  );
  return (
    <>
      <section
        aria-labelledby="pf-sair"
        className="max-md:hidden flex flex-wrap items-center justify-between gap-4 p-6 rounded-xl border border-line bg-surface"
      >
        <div>
          <h2 id="pf-sair" className="m-0 font-display font-semibold text-[20px] leading-[26px] text-ink">
            {t("signOutTitle")}
          </h2>
          <p className="m-0 mt-[2px] font-sans font-medium text-[13px] leading-[18px] text-ink-muted">
            {t("signOutSubtitle")}
          </p>
        </div>
        {button}
      </section>
      <div className="md:hidden flex justify-center">{button}</div>
    </>
  );
}
