import { getOralSession } from "@/lib/api/oralServer";
import { OralRoom } from "@/components/oral/OralRoom";
import { oralLocale } from "@/components/oral/oralLanguage";
import { isLocale } from "@/i18n/config";
import { loadMessages } from "@/i18n/messages";
import { createTranslator } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";

type Props = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata() {
  const t = await getTranslations("oral");
  return { title: t("sessionMetaTitle") };
}

export default async function OralSessaoPage({ params }: Props) {
  const { id } = await params;
  const session = await getOralSession(id);
  const locale = await getLocale();
  const questionLocale = session.language ? oralLocale(session.language) : isLocale(locale) ? locale : "pt-BR";
  // "Caiu Internet." é dito no idioma das perguntas, e o navegador só tem os textos do idioma do app.
  const t = createTranslator({
    locale: questionLocale,
    messages: await loadMessages(questionLocale),
    namespace: "oral",
  });
  const topics = new Set(session.questions.flatMap((q) => (q.topic ? [q.topic] : [])));
  const drawnTopics = Object.fromEntries([...topics].map((topic) => [topic, t("drawnTopic", { topic })]));
  // A chave zera o estado ao trocar de sessão ("Nova rodada").
  return <OralRoom key={session.id} session={session} questionLocale={questionLocale} drawnTopics={drawnTopics} />;
}
