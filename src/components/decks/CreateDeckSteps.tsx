import { useTranslations } from "next-intl";

export type MissingStep =
  | "import"
  | "import-reading"
  | "name"
  | "year"
  | "subjects";

const MISSING_KEY = {
  import: "missingImport",
  "import-reading": "missingReading",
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
