"use client";

import { useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, FileUp, Lightbulb, PenLine } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { FileDrop } from "@/components/ui/FileDrop";
import { Tag } from "@/components/ui/Tag";
import { ImportFileCard } from "@/components/decks/ImportFileCard";
import { ImportPromptNotice } from "@/components/decks/ImportPromptNotice";
import { DeckForm, type DeckFormValues } from "@/components/decks/DeckForm";
import { MissingLine, type MissingStep } from "@/components/decks/CreateDeckSteps";
import {
  ManualCardsEditor,
  draftComplete,
  draftHasText,
  draftToCard,
  draftsUploading,
  focusDraft,
  markIncomplete,
  newDraft,
  pageOfDraft,
  type CardDraft,
} from "@/components/decks/ManualCardsEditor";
import { useDeckFiles } from "@/components/decks/useDeckFiles";
import { useCourseQuery } from "@/lib/api/courses";
import { useCreateDeck } from "@/lib/api/decks";
import { isApiError } from "@/lib/api/base";
import { SubscriptionNotice } from "@/components/billing/SubscriptionNotice";
import { useAccessGate } from "@/components/billing/useAccessGate";
import { useTranslations } from "next-intl";
import { useFormat } from "@/i18n/format";

/**
 * Cards por página na lista. Fechados (os do arquivo) cabem numa tela; abertos (os escritos à
 * mão) ficam um pouco além, sem obrigar a rolar o arquivo inteiro.
 */
const CARDS_PER_PAGE = 10;

/**
 * Criar deck: os cards vêm de dois jeitos, misturados à vontade antes de salvar. Arquivos
 * (PDF/Word, mais de um) viram cards no fim da lista quando a leitura termina; "Escrever card"
 * abre um card em branco. Todos podem ser editados ou removidos. Só "Criar deck" grava.
 */
export default function CriarDeckPage() {
  const router = useRouter();
  const t = useTranslations("decks");
  const course = useCourseQuery();
  const f = useFormat();
  const createDeck = useCreateDeck();
  // Sem assinatura ativa, a página mostra só o aviso no lugar da área de montar o deck.
  const gate = useAccessGate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [drafts, setDrafts] = useState<CardDraft[]>([]);
  const [page, setPage] = useState(1);
  const [topError, setTopError] = useState<string | null>(null);

  const deckFiles = useDeckFiles({
    onReady: (file, detail) =>
      setDrafts((ds) => [
        ...ds,
        ...detail.pairs.map((p) =>
          newDraft({ question: p.question, answer: p.answer ?? "", fileKey: file.key, collapsed: true }),
        ),
      ]),
    onError: (err) => {
      if (gate.handle(err)) return;
      setTopError(isApiError(err) ? err.message : t("uploadError"));
    },
  });
  const files = deckFiles.files;

  const [values, setValues] = useState<DeckFormValues>({
    name: "",
    year: null,
    subjectIds: [],
    visibility: "PRIVATE",
  });
  const [nameTouched, setNameTouched] = useState(false);

  const suggestedName = files.find((file) => file.detail?.status === "READY")?.detail?.suggestedName ?? "";
  const effectiveName = nameTouched ? values.name : (values.name || suggestedName);

  function addFile(file: File) {
    setTopError(null);
    void deckFiles.add(file);
  }

  /** Tirar o arquivo tira os cards dele (mesmo os já editados). */
  function removeFile(key: string) {
    deckFiles.remove(key);
    setDrafts((ds) => ds.filter((d) => d.fileKey !== key));
  }

  function startWriting() {
    const draft = newDraft();
    flushSync(() => {
      setDrafts([...drafts, draft]);
      setPage(Math.ceil((drafts.length + 1) / CARDS_PER_PAGE));
    });
    focusDraft(draft.key);
  }

  const years = course.data ? Array.from({ length: course.data.years }, (_, i) => i + 1) : [];
  const subjects = course.data?.subjects ?? [];

  const reading = files.some((file) => file.detail?.status !== "READY" && file.detail?.status !== "FAILED");
  const readyCount = drafts.filter(draftComplete).length;
  const missingAnswers = drafts.filter(
    (d) => d.fileKey && (d.question.trim() || d.questionImage) && !d.answer.trim() && !d.answerImage,
  ).length;
  const started = files.length > 0 || drafts.length > 0;

  const missing = useMemo<MissingStep | null>(() => {
    if (reading) return "import-reading";
    if (draftsUploading(drafts)) return "image-uploading";
    if (!drafts.some(draftHasText)) return "cards";
    if (!effectiveName.trim()) return "name";
    if (values.year === null) return "year";
    if (values.subjectIds.length === 0) return "subjects";
    return null;
  }, [reading, drafts, effectiveName, values.year, values.subjectIds]);

  async function submit() {
    if (missing !== null) return;
    // Card escrito pela metade: marca, abre e põe o foco nele em vez de criar sem ele.
    const { marked, firstInvalid } = markIncomplete(drafts);
    if (firstInvalid) {
      flushSync(() => {
        setDrafts(marked);
        setPage(pageOfDraft(marked, firstInvalid.key, CARDS_PER_PAGE));
      });
      focusDraft(firstInvalid.key, firstInvalid.question.trim() || firstInvalid.questionImage ? "answer" : "question");
      return;
    }
    const cards = drafts.filter(draftComplete).map(draftToCard);
    if (cards.length === 0) return;

    setTopError(null);
    try {
      const deck = await createDeck.mutateAsync({
        importIds: files.flatMap((file) =>
          file.importId && file.detail?.status === "READY" ? [file.importId] : [],
        ),
        cards,
        name: effectiveName.trim(),
        year: values.year!,
        subjectIds: values.subjectIds,
        visibility: values.visibility,
      });
      router.push(`/flashcards/${deck.id}`);
    } catch (err) {
      if (gate.handle(err)) return;
      setTopError(isApiError(err) ? err.message : t("createError"));
    }
  }

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <header className="flex flex-col gap-2">
        <Link
          href="/flashcards"
          className="inline-flex items-center gap-1 h-control-sm px-3 -ml-3 self-start rounded-md text-ink-muted font-sans font-semibold text-[14px] leading-none no-underline hover:bg-surface-2 hover:text-ink [&_svg]:size-[18px]"
        >
          <ArrowLeft aria-hidden strokeWidth={1.75} />
          {t("title")}
        </Link>
        <h1 className="m-0 font-display font-bold text-title-1 text-ink">{t("createDeck")}</h1>
        <p className="m-0 font-sans text-body text-ink-muted">
          {t("createSubtitle")}
        </p>
      </header>

      {topError ? (
        <p role="alert" className="m-0 px-3 py-2 rounded-md bg-danger-soft text-danger font-sans font-medium text-[13px] leading-[18px]">
          {topError}
        </p>
      ) : null}

      {gate.blocked ? (
        <SubscriptionNotice what="create" />
      ) : (
        <div className="grid gap-6 md:grid-cols-[3fr_2fr] md:items-start">
          <div className="min-w-0 flex flex-col gap-6">
            {!started ? (
              <Section icon={<Lightbulb strokeWidth={1.75} />} title={t("promptSectionTitle")}>
                <ImportPromptNotice />
              </Section>
            ) : null}

            <Section
              step="1"
              title={t("cardsStep")}
              right={
                missingAnswers > 0 ? (
                  <Tag tone="accent">{t("toReview", { count: missingAnswers })}</Tag>
                ) : readyCount > 0 ? (
                  <Tag tone="brand">{f.cards(readyCount)}</Tag>
                ) : null
              }
            >
              {!started ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <FileDrop state={{ kind: "idle" }} onFile={addFile} className="[&>label]:h-full" />
                  <button
                    type="button"
                    onClick={startWriting}
                    className={
                      "grid content-center justify-items-center gap-2 px-6 py-8 rounded-lg border-[1.5px] border-dashed border-line-strong bg-surface text-center cursor-pointer " +
                      "transition-[background-color,border-color] duration-(--dur-fast) ease-out hover:border-primary hover:bg-primary-soft"
                    }
                  >
                    <span
                      aria-hidden
                      className="grid place-items-center size-[52px] mb-1 rounded-full bg-primary-soft text-on-primary-soft [&_svg]:size-6"
                    >
                      <PenLine strokeWidth={1.75} />
                    </span>
                    <span className="font-sans font-semibold text-[15px] leading-[22px] text-ink">{t("writeCards")}</span>
                    <span className="font-sans font-medium text-[12px] leading-4 text-ink-muted">{t("writeCardsHint")}</span>
                  </button>
                </div>
              ) : (
                <>
                  {files.length > 0 ? (
                    <div className="grid gap-2">
                      {files.map((file) => (
                        <ImportFileCard
                          key={file.key}
                          file={file.file}
                          importDetail={file.detail}
                          onRemove={() => removeFile(file.key)}
                        />
                      ))}
                    </div>
                  ) : null}
                  <ManualCardsEditor
                    drafts={drafts}
                    onChange={setDrafts}
                    disabled={createDeck.isPending}
                    scrollable={false}
                    allowEmpty
                    pagination={{ page, pageSize: CARDS_PER_PAGE, onPageChange: setPage }}
                    addLabel={t("writeCard")}
                    actions={
                      <Button
                        variant="secondary"
                        size="sm"
                        iconLeft={<FileUp strokeWidth={1.75} className="size-[18px]" />}
                        onClick={() => fileInputRef.current?.click()}
                        disabled={createDeck.isPending}
                      >
                        {t("addModeFile")}
                      </Button>
                    }
                  />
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
            </Section>
          </div>

          <aside className="min-w-0 md:sticky md:top-6">
            <Section step="2" title={t("detailsStep")}>
              <DeckForm
                years={years}
                subjects={subjects}
                value={{ ...values, name: effectiveName }}
                nameHint={
                  !nameTouched && suggestedName && effectiveName === suggestedName
                    ? t("suggestedName")
                    : undefined
                }
                onChange={(next) => {
                  if (next.name !== effectiveName) setNameTouched(true);
                  setValues(next);
                }}
              />
              <hr className="border-0 border-t border-line" />
              <div className="flex flex-col gap-[10px]">
                <Button
                  variant="primary"
                  size="lg"
                  block
                  onClick={submit}
                  disabled={missing !== null || createDeck.isPending}
                  loading={createDeck.isPending}
                  loadingText={t("creating")}
                >
                  {t("createDeck")}
                </Button>
                <MissingLine step={missing} />
              </div>
            </Section>
          </aside>
        </div>
      )}
    </div>
  );
}

/** cd-card com a etapa numerada (cd-step): bolinha primary-soft de 26px com o número ou um ícone. */
function Section({
  step,
  icon,
  title,
  right,
  children,
}: {
  step?: string;
  icon?: React.ReactNode;
  title: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 md:gap-5 p-5 md:p-6 rounded-xl border border-line bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-[10px]">
          {step || icon ? (
            <span
              aria-hidden
              className="grid place-items-center size-[26px] shrink-0 rounded-full bg-primary-soft text-on-primary-soft font-sans font-bold text-[13px] leading-none [&_svg]:size-[14px]"
            >
              {step ?? icon}
            </span>
          ) : null}
          <h2 className="m-0 font-display font-semibold text-[20px] leading-[26px] text-ink">{title}</h2>
        </div>
        {right}
      </div>
      {children}
    </section>
  );
}
