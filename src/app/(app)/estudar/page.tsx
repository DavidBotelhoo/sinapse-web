import { getStudyOverview } from "@/lib/api/studyServer";
import { StudyPicker } from "@/components/study/StudyPicker";
import { StudyEmpty } from "@/components/study/StudyEmpty";
import { OralBanner } from "@/components/oral/OralBanner";
import { getTranslations } from "next-intl/server";

export async function generateMetadata() {
  const t = await getTranslations("study");
  return { title: t("metaTitle") };
}

export default async function EstudarPage() {
  const overview = await getStudyOverview();
  return (
    <div className="flex flex-col gap-8">
      {overview.decks.length === 0 ? <StudyEmpty /> : <StudyPicker overview={overview} />}
      <OralBanner />
    </div>
  );
}
