import { AccountForm } from "@/components/profile/AccountForm";
import { SecurityCard } from "@/components/profile/SecurityCard";
import { LanguageCard } from "@/components/profile/LanguageCard";
import { AppearanceCard, SignOutCard } from "@/components/profile/AppearanceAndSignOut";
import { getTranslations } from "next-intl/server";

export async function generateMetadata() {
  const t = await getTranslations("metadata");
  return { title: t("profile") };
}

/** Aba Conta (telas 24 e 25). */
export default function PerfilPage() {
  return (
    <div className="flex flex-col gap-7 md:gap-8">
      <AccountForm />
      <AppearanceCard />
      <LanguageCard />
      <SecurityCard />
      <SignOutCard />
    </div>
  );
}
