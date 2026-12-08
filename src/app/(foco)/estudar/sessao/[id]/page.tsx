import { getStudySession } from "@/lib/api/studyServer";
import { StudySession } from "@/components/study/StudySession";
import { getTranslations } from "next-intl/server";

type Props = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata() {
  const t = await getTranslations("study");
  return { title: t("sessionMetaTitle") };
}

export default async function SessaoPage({ params }: Props) {
  const { id } = await params;
  const session = await getStudySession(id);
  // A chave zera o estado ao trocar de sessão ("Estudar novamente").
  return <StudySession key={session.sessionId} session={session} />;
}
