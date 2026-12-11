import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";

/** Título da aba em /oral e /oral/novo (a página do conjunto troca pelo nome dele). */
export async function generateMetadata() {
  const t = await getTranslations("oral");
  return { title: t("metaTitle") };
}

export default function OralLayout({ children }: { children: ReactNode }) {
  return children;
}
