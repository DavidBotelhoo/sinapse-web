import { CircleCheck } from "lucide-react";
import { useTranslations } from "next-intl";

/** Confirmação depois de denunciar um deck. */
export function ReportedNotice() {
  const t = useTranslations("decks");
  return (
    <p
      role="status"
      className="m-0 flex items-center gap-2 px-3 py-2 rounded-md bg-success-soft text-success font-sans font-medium text-[13px] leading-[18px] [&_svg]:size-4 [&_svg]:shrink-0"
    >
      <CircleCheck aria-hidden strokeWidth={1.75} />
      {t("reported")}
    </p>
  );
}
