"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, FileUp, Lightbulb, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Chip, Chips } from "@/components/ui/Chip";
import { FileDrop } from "@/components/ui/FileDrop";
import { Tag } from "@/components/ui/Tag";
import { TextField } from "@/components/ui/TextField";
import { ImportPromptNotice } from "@/components/decks/ImportPromptNotice";
import { SubscriptionNotice } from "@/components/billing/SubscriptionNotice";
import { useAccessGate } from "@/components/billing/useAccessGate";
import { OralFileCard } from "@/components/oral/OralFileCard";
import { OralQuestionList } from "@/components/oral/OralQuestionList";
import { OralSection, backLinkClass } from "@/components/oral/OralSection";
import { useOralFiles } from "@/components/oral/useOralFiles";
import {
  draftFromImport,
  isIncomplete,
  toCreateQuestion,
  type QuestionDraft,
} from "@/components/oral/questionDraft";
import { ORAL_LANGUAGES, oralLanguage } from "@/components/oral/oralLanguage";
import { useCreateOralSet, type OralLanguage } from "@/lib/api/oral";
import { isApiError } from "@/lib/api/base";
import { useLocale, useTranslations } from "next-intl";

type Missing = "reading" | "questions" | "incomplete" | "title";

/**
 * Novo conjunto do oral: a pessoa gera o arquivo na IA dela com o prompt do app, envia (um ou
 * mais arquivos), confere a prévia (as completadas pela IA vêm marcadas) e cria o conjunto.
 */
export default function NovoOralPage() {
  const router = useRouter();
  const t = useTranslations("oral");
  const locale = useLocale();
  const createSet = useCreateOralSet();
  const gate = useAccessGate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [drafts, setDrafts] = useState<QuestionDraft[]>([]);
  const [topError, setTopError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [titleTouched, setTitleTouched] = useState(false);
  // null: vale o idioma detectado no arquivo.
  const [chosenLanguage, setChosenLanguage] = useState<OralLanguage | null>(null);

  const oralFiles = useOralFiles({
    onReady: (file, detail) =>
      setDrafts((ds) => [...ds, ...detail.questions.map((q) => draftFromImport(q, file.key))]),
    onError: (err) => {
      if (gate.handle(err)) return;
      setTopError(isApiError(err) ? err.message : t("uploadError"));
    },
  });
  const files = oralFiles.files;

  const suggested = files.find((f) => f.detail?.status === "READY")?.detail?.suggestedName ?? "";
  const effectiveTitle = titleTouched ? title : title || suggested;

  const detectedLanguage = files.find((f) => f.detail?.language)?.detail?.language ?? null;
  const language = chosenLanguage ?? detectedLanguage ?? oralLanguage(locale);

  const reading = files.some((f) => f.detail?.status !== "READY" && f.detail?.status !== "FAILED");
  const incompleteCount = drafts.filter(isIncomplete).length;
  const aiCount = drafts.filter((d) => d.aiGenerated).length;
  const topics = new Set(drafts.map((d) => d.topic.trim()).filter(Boolean)).size;
  const started = files.length > 0 || drafts.length > 0;

  const missing = useMemo<Missing | null>(() => {
    if (reading) return "reading";
    if (drafts.length === 0) return "questions";
    if (incompleteCount > 0) return "incomplete";
    if (!effectiveTitle.trim()) return "title";
    return null;
  }, [reading, drafts.length, incompleteCount, effectiveTitle]);

  function addFile(file: File) {
    setTopError(null);
    void oralFiles.add(file);
  }

  function removeFile(key: string) {
    oralFiles.remove(key);
    setDrafts((ds) => ds.filter((d) => d.fileKey !== key));
  }

  async function submit() {
    if (missing !== null) return;
    setTopError(null);
    try {
      const set = await createSet.mutateAsync({
        title: effectiveTitle.trim(),
        language,
        importIds: files.flatMap((f) => (f.importId && f.detail?.status === "READY" ? [f.importId] : [])),
        questions: drafts.map(toCreateQuestion),
      });
      router.push(`/oral/${set.id}`);
    } catch (err) {
      if (gate.handle(err)) return;
      setTopError(isApiError(err) ? err.message : t("createError"));
    }
  }

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <header className="flex flex-col gap-2">
        <Link href="/oral" className={backLinkClass}>
          <ArrowLeft aria-hidden strokeWidth={1.75} />
          {t("title")}
        </Link>
        <h1 className="m-0 font-display font-bold text-title-1 text-ink">{t("createTitle")}</h1>
        <p className="m-0 font-sans text-body text-ink-muted">{t("createSubtitle")}</p>
      </header>

      {topError ? (
        <p role="alert" className="m-0 px-3 py-2 rounded-md bg-danger-soft text-danger font-sans font-medium text-[13px] leading-[18px]">
          {topError}
        </p>
      ) : null}

      {gate.blocked ? (
        <SubscriptionNotice what="import" />
      ) : (
        <div className="grid gap-6 md:grid-cols-[3fr_2fr] md:items-start">
          <div className="min-w-0 flex flex-col gap-6">
            {!started ? (
              <OralSection icon={<Lightbulb strokeWidth={1.75} />} title={t("promptSectionTitle")}>
                <ImportPromptNotice prompt={t("importPrompt")} intro={t("promptIntro")} outro={t("promptOutro")} />
              </OralSection>
            ) : null}

            <OralSection
              step="1"
              title={t("questionsStep")}
              right={
                incompleteCount > 0 ? (
                  <Tag tone="accent">{t("toReview", { count: incompleteCount })}</Tag>
                ) : drafts.length > 0 ? (
                  <Tag tone="brand">{t("questionsCount", { count: drafts.length })}</Tag>
                ) : null
              }
            >
              {!started ? (
                <FileDrop state={{ kind: "idle" }} onFile={addFile} />
              ) : (
                <>
                  <div className="grid gap-2">
                    {files.map((file) => (
                      <OralFileCard
                        key={file.key}
                        file={file.file}
                        detail={file.detail}
                        onRemove={() => removeFile(file.key)}
                      />
                    ))}
                  </div>
                  {aiCount > 0 ? (
                    <p className="flex items-start gap-2 m-0 px-3 py-[10px] rounded-md bg-surface-2 font-sans font-medium text-[13px] leading-[18px] text-ink-muted [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:mt-[1px]">
                      <Sparkles aria-hidden strokeWidth={1.75} />
                      {t("aiNotice", { count: aiCount })}
                    </p>
                  ) : null}
                  {drafts.length > 0 ? (
                    <OralQuestionList drafts={drafts} onChange={setDrafts} disabled={createSet.isPending} />
                  ) : null}
                  <Button
                    variant="secondary"
                    size="sm"
                    className="self-start"
                    iconLeft={<FileUp strokeWidth={1.75} className="size-[18px]" />}
                    onClick={() => fileInputRef.current?.click()}
                    disabled={createSet.isPending}
                  >
                    {t("addFile")}
                  </Button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.docx"
                    tabIndex={-1}
                    aria-hidden
                    className="sr-only"
                    onChange={(e) => {
                      const picked = e.target.files?.[0];
                      e.target.value = "";
                      if (picked) addFile(picked);
                    }}
                  />
                </>
              )}
            </OralSection>
          </div>

          <aside className="min-w-0 md:sticky md:top-6">
            <OralSection step="2" title={t("detailsStep")}>
              <TextField
                label={t("titleLabel")}
                placeholder={t("titlePlaceholder")}
                maxLength={120}
                value={effectiveTitle}
                hint={!titleTouched && suggested && effectiveTitle === suggested ? t("suggestedName") : undefined}
                onChange={(e) => {
                  setTitleTouched(true);
                  setTitle(e.target.value);
                }}
              />
              {drafts.length > 0 ? (
                <div className="grid gap-2">
                  <span className="font-sans font-semibold text-[14px] leading-5 text-ink">{t("languageLabel")}</span>
                  <Chips group="radio" label={t("languageLabel")}>
                    {ORAL_LANGUAGES.map((l) => (
                      <Chip
                        key={l.value}
                        role="radio"
                        lang={l.locale}
                        selected={language === l.value}
                        onClick={() => setChosenLanguage(l.value)}
                      >
                        {l.label}
                      </Chip>
                    ))}
                  </Chips>
                  <p className="m-0 font-sans font-medium text-[13px] leading-[18px] text-ink-muted">
                    {!chosenLanguage && detectedLanguage ? t("languageDetected") : t("languageHint")}
                  </p>
                </div>
              ) : null}
              {drafts.length > 0 ? (
                <p className="m-0 font-sans font-medium text-[14px] leading-5 text-ink-muted">
                  {t("questionsCount", { count: drafts.length })}
                  {topics > 0 ? ` · ${t("topicsCount", { count: topics })}` : ""}
                </p>
              ) : null}
              <hr className="border-0 border-t border-line" />
              <div className="flex flex-col gap-[10px]">
                <Button
                  variant="primary"
                  size="lg"
                  block
                  onClick={submit}
                  disabled={missing !== null || createSet.isPending}
                  loading={createSet.isPending}
                  loadingText={t("creating")}
                >
                  {t("createSet")}
                </Button>
                {missing ? (
                  <p className="m-0 text-center font-sans font-medium text-[13px] leading-[18px] text-ink-muted">
                    {missing === "reading"
                      ? t("missingReading")
                      : missing === "questions"
                        ? t("missingQuestions")
                        : missing === "incomplete"
                          ? t("missingIncomplete", { count: incompleteCount })
                          : t("missingTitle")}
                  </p>
                ) : null}
              </div>
            </OralSection>
          </aside>
        </div>
      )}
    </div>
  );
}
