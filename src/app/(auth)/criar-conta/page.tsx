import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AuthPanel } from "@/components/auth/AuthPanel";
import { getTranslations } from "next-intl/server";

export async function generateMetadata() {
  const t = await getTranslations("metadata");
  return { title: t("signUp") };
}

export default async function CriarContaPage() {
  const store = await cookies();
  if (store.has("sn_access")) redirect("/inicio");
  return <AuthPanel initialMode="signup" />;
}
