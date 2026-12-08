import { getStudyOverview } from "@/lib/api/studyServer";
import { StudyPicker } from "@/components/study/StudyPicker";
import { StudyEmpty } from "@/components/study/StudyEmpty";
import { getTranslations } from "next-intl/server";

export async function generateMetadata() {
  const t = await getTranslations("study");
  return { title: t("metaTitle") };
}

export default async function EstudarPage() {
  const overview = await getStudyOverview();
  if (overview.decks.length === 0) return <StudyEmpty />;
  return <StudyPicker overview={overview} />;
}
