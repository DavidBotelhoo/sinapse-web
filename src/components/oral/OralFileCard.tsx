"use client";

import { CheckCircle2, CircleAlert, X } from "lucide-react";
import { ProgressBar } from "@/components/ui/StatCard";
import type { OralImportDetail } from "@/lib/api/oral";
import { cn } from "@/lib/cn";
import { useTranslations } from "next-intl";

/** O arquivo enviado na tela Novo conjunto: leitura, perguntas encontradas ou falha. */
export function OralFileCard({
  file,
  detail,
  onRemove,
}: {
  file: File;
  detail?: OralImportDetail;
  onRemove: () => void;
}) {
  const t = useTranslations("oral");
  const tUi = useTranslations("ui");
  const badge = file.name.toLowerCase().endsWith(".pdf") ? "PDF" : "DOCX";
  const status = detail?.status ?? "PENDING";
  const reading = status === "PENDING" || status === "PROCESSING";
  const found = detail?.questionsFound ?? 0;
  const review = detail?.needsReviewCount ?? 0;

  return (
    <div className="flex items-center gap-3 pl-4 pr-3 py-3 rounded-md border border-line bg-surface">
      <span
        aria-hidden
        className="grid place-items-center w-10 h-12 shrink-0 rounded-[8px] bg-surface-2 text-ink-muted font-sans font-extrabold text-[10px] leading-none tracking-wider"
      >
        {badge}
      </span>
      <div className="flex-1 min-w-0 grid gap-[6px]">
        <span className="font-sans font-semibold text-[14px] leading-5 text-ink overflow-hidden text-ellipsis whitespace-nowrap">
          {file.name}
        </span>
        {reading ? (
          <>
            <ProgressBar value={detail?.progress ?? 0} label={tUi("readingFile")} />
            <Meta tone="muted">{t("fileReading", { pct: Math.round(detail?.progress ?? 0) })}</Meta>
          </>
        ) : status === "FAILED" ? (
          <Meta tone="warn">
            <CircleAlert aria-hidden strokeWidth={1.75} />
            {t("fileFailed")}
          </Meta>
        ) : found === 0 ? (
          <Meta tone="warn">
            <CircleAlert aria-hidden strokeWidth={1.75} />
            {t("fileEmpty")}
          </Meta>
        ) : review > 0 ? (
          <Meta tone="warn">
            <CircleAlert aria-hidden strokeWidth={1.75} />
            {t("fileReadyReview", { count: found, review })}
          </Meta>
        ) : (
          <Meta tone="ok">
            <CheckCircle2 aria-hidden strokeWidth={1.75} />
            {t("fileReady", { count: found })}
          </Meta>
        )}
      </div>
      <button
        type="button"
        aria-label={reading ? tUi("cancelReading") : tUi("removeFile")}
        onClick={onRemove}
        className="grid place-items-center size-control-sm rounded-full bg-transparent text-ink-muted cursor-pointer hover:bg-surface-2 hover:text-ink [&_svg]:size-5"
      >
        <X aria-hidden strokeWidth={1.75} />
      </button>
    </div>
  );
}

function Meta({ tone, children }: { tone: "muted" | "ok" | "warn"; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "flex items-center gap-[6px] font-sans font-medium text-[12px] leading-4 [&_svg]:size-[14px] [&_svg]:shrink-0",
        tone === "ok" ? "text-success" : tone === "warn" ? "text-warning" : "text-ink-muted",
      )}
    >
      {children}
    </span>
  );
}
