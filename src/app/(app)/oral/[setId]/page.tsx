import { getOralSet } from "@/lib/api/oralServer";
import { OralSetView } from "@/components/oral/OralSetView";
import { getTranslations } from "next-intl/server";

type Props = {
  params: Promise<{ setId: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { setId } = await params;
  const [set, t] = await Promise.all([getOralSet(setId), getTranslations("oral")]);
  return { title: t("setMetaTitle", { title: set.title }) };
}

export default async function OralSetPage({ params }: Props) {
  const { setId } = await params;
  const set = await getOralSet(setId);
  return <OralSetView key={set.id} initial={set} />;
}
