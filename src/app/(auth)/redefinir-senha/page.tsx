import { Wordmark } from "@/components/app/Wordmark";
import { ForgotForm } from "@/components/auth/ForgotForm";
import { ResetForm } from "@/components/auth/ResetForm";
import { getTranslations } from "next-intl/server";

export async function generateMetadata() {
  const t = await getTranslations("metadata");
  return { title: t("resetPassword") };
}

type Props = {
  searchParams: Promise<{ token?: string | string[] }>;
};

export default async function RedefinirSenhaPage({ searchParams }: Props) {
  const params = await searchParams;
  const rawToken = params.token;
  const token = Array.isArray(rawToken) ? rawToken[0] : rawToken;
  const t = await getTranslations("auth");

  return (
    <div className="mx-auto w-full max-w-[460px] grid gap-6 p-8 rounded-xl bg-surface shadow-lg">
      <div className="flex justify-center md:hidden">
        <Wordmark size="md" />
      </div>
      {token ? (
        <>
          <Header title={t("resetTitle")} subtitle={t("resetSubtitle")} />
          <ResetForm token={token} />
        </>
      ) : (
        <>
          <Header title={t("forgotTitle")} subtitle={t("forgotSubtitle")} />
          <ForgotForm />
        </>
      )}
    </div>
  );
}

function Header({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="grid gap-2 text-center">
      <h1 className="m-0 font-display font-bold text-title-1 text-ink">{title}</h1>
      <p className="m-0 font-sans text-ink-muted">{subtitle}</p>
    </div>
  );
}
