import { useTranslations } from "next-intl";

export type MissingStep =
  | "cards"
  | "import-reading"
  | "image-uploading"
  | "name"
  | "year"
  | "subjects";

const MISSING_KEY = {
  cards: "missingCards",
  "import-reading": "missingReading",
  "image-uploading": "missingImages",
  name: "missingName",
  year: "missingYear",
  subjects: "missingSubjects",
} as const satisfies Record<MissingStep, string>;

export function MissingLine({ step }: { step: MissingStep | null }) {
  const t = useTranslations("decks");
  if (!step) return null;
  return (
    <p className="m-0 text-center font-sans font-medium text-[13px] leading-[18px] text-ink-muted">
      {t(MISSING_KEY[step])}
    </p>
  );
}
