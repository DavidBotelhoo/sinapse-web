"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Mic,
  RotateCcw,
  Scale,
  Send,
  SkipForward,
  Square,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Chip, Chips } from "@/components/ui/Chip";
import { cardTextareaClass } from "@/components/decks/CardEditInline";
import { FocusBar } from "@/components/study/FocusBar";
import { clockLabel } from "@/components/study/format";
import { useNow } from "@/components/study/useNow";
import { SubscriptionNotice } from "@/components/billing/SubscriptionNotice";
import { useAccessGate } from "@/components/billing/useAccessGate";
import { isApiError } from "@/lib/api/base";
import {
  disputeOralAttempt,
  fetchOralSession,
  fetchOralSpeech,
  submitOralAnswer,
  useInvalidateOral,
  useStartOralSession,
  type OralAnswerMode,
  type OralAttempt,
  type OralSession,
} from "@/lib/api/oral";
import { cn } from "@/lib/cn";
import { useLocale, useTranslations } from "next-intl";
import { useFormat } from "@/i18n/format";
import { OralProfessor, ProfessorBubble } from "./OralProfessor";
import { OralResult, verdictOf } from "./OralResult";
import {
  speechLang,
  useDictation,
  useReadAloud,
  useSpeaker,
  voiceLevel,
  type SpeechLine,
} from "./useSpeech";
import { oralLanguage, oralLanguageLabel } from "./oralLanguage";
import type { AppLocale } from "@/i18n/config";

type Phase = "answer" | "grading" | "result";

const MAX_ANSWER = 8000;

const VARIANTS = [0, 1, 2] as const;

function pick<T>(list: readonly T[]): T {
  return list[Math.floor(Math.random() * list.length)] as T;
}

function firstOpen(questions: OralSession["questions"], from = 0) {
  const after = questions.findIndex((q, i) => i >= from && q.attempt === null);
  if (after >= 0) return after;
  return questions.findIndex((q) => q.attempt === null);
}

/**
 * A sala do oral. Começa na porta ("Entrar na sala"): o clique libera o som no navegador, e o
 * professor cumprimenta, anuncia o tema e faz a pergunta, com o balão mostrando o que ele diz. A
 * pessoa responde falando ou escrevendo, a IA corrige pela rubrica e o professor lê o comentário;
 * se ela discordar, pede a revisão. No fim, o resumo da rodada. Recarregar volta para a porta e
 * continua da primeira pergunta sem resposta.
 *
 * A fala só começa a partir de cliques (entrar, próxima, enviar), nunca de um efeito: o navegador
 * bloqueia som sem clique, e o modo estrito do React desmontaria e cancelaria a fala.
 *
 * São dois idiomas: o do app (saudação, transições, encerramento e botões) e o das perguntas (tema
 * sorteado, pergunta, comentário e, de início, o microfone). `drawnTopics` traz o anúncio de cada
 * tema já escrito no idioma das perguntas.
 */
export function OralRoom({
  session: initial,
  questionLocale,
  drawnTopics,
}: {
  session: OralSession;
  questionLocale: AppLocale;
  drawnTopics: Record<string, string>;
}) {
  const t = useTranslations("oral");
  const f = useFormat();
  const locale = useLocale();
  const router = useRouter();
  const gate = useAccessGate();
  const invalidate = useInvalidateOral();
  const restart = useStartOralSession();
  // O navegador só transcreve um idioma por vez: quem mistura os dois troca aqui.
  const [micLocale, setMicLocale] = useState<AppLocale>(questionLocale);
  const dictation = useDictation(speechLang(micLocale));
  const sessionId = initial.id;
  const fetchAudio = useCallback(
    (line: SpeechLine) =>
      fetchOralSpeech(sessionId, line.text, oralLanguage(line.locale)),
    [sessionId],
  );
  const speaker = useSpeaker(fetchAudio);
  const [readAloud, setReadAloud] = useReadAloud();

  const [session, setSession] = useState(initial);
  const [index, setIndex] = useState(() => firstOpen(initial.questions));
  const [phase, setPhase] = useState<Phase>("answer");
  const [transcript, setTranscript] = useState("");
  const [usedVoice, setUsedVoice] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [disputesLeft, setDisputesLeft] = useState(initial.disputesLeftToday);
  const [disputing, setDisputing] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [entered, setEntered] = useState(
    () => firstOpen(initial.questions) < 0,
  );
  /** Uma fala no idioma do app. */
  const app = (text: string): SpeechLine => ({ text, locale });
  /** Uma fala no idioma das perguntas. */
  const asks = (text: string): SpeechLine => ({ text, locale: questionLocale });
  const [bubble, setBubble] = useState<SpeechLine>(() =>
    app(firstOpen(initial.questions) < 0 ? t("closing") : t("enterBubble")),
  );
  // A área de resposta aparece quando o professor chega na pergunta.
  const [asked, setAsked] = useState(false);

  const [startedAt] = useState(() => Date.now());
  const now = useNow();
  const timeLabel = now !== null ? clockLabel(now - startedAt) : "00:00";

  const total = session.questions.length;
  const done = session.questions.filter((q) => q.attempt !== null).length;
  const summary = index < 0;
  const question = summary ? undefined : session.questions[index];
  const attempt = question?.attempt ?? null;
  const shownPhase: Phase = attempt ? "result" : phase;

  const subtitle = [
    session.topic ?? t("allTopics"),
    t("questionsCount", { count: total }),
  ].join(" · ");
  const exitHref = `/oral/${session.setId}`;

  /**
   * O professor diz `lines` em sequência e o balão acompanha. Sem voz (desligada ou sem suporte),
   * o balão mostra direto `lines[focus]`. Com `reveal`, a área de resposta aparece quando ele chega
   * na última fala (a pergunta). `force` fala mesmo com "Ler em voz alta" desligado (o Repetir).
   */
  function present(
    lines: SpeechLine[],
    focus: number,
    reveal: boolean,
    force = false,
  ) {
    const line = lines[focus] ?? app("");
    if (!speaker.supported || !(readAloud || force)) {
      speaker.cancel();
      setBubble(line);
      if (reveal) setAsked(true);
      return;
    }
    setBubble(lines[0] ?? line);
    speaker.say(lines, {
      retry: force,
      onLine: (i) => {
        setBubble(lines[i] ?? line);
        if (reveal && i === lines.length - 1) setAsked(true);
      },
      onDone: () => {
        setBubble(line);
        if (reveal) setAsked(true);
      },
    });
  }

  /** A pergunta como o professor diz: no "Todos os temas", antes ele conta o tema sorteado. */
  function questionLines(q: OralSession["questions"][number]) {
    return [
      ...(!session.topic && q.topic
        ? [asks(drawnTopics[q.topic] ?? q.topic)]
        : []),
      asks(q.question),
    ];
  }

  /** O comentário da correção e, se houver, a repergunta. */
  function feedbackLines(a: OralAttempt) {
    return [a.feedback, ...(a.followUp ? [a.followUp] : [])].map(asks);
  }

  function enter() {
    // Ainda dentro do clique: libera o som que vai chegar da API.
    speaker.prime();
    setEntered(true);
    if (!question) return;
    const intro =
      done === 0
        ? [
            t(`greet.${pick(VARIANTS)}`),
            session.topic
              ? t("introTopic", { topic: session.topic, count: total })
              : t("introAllTopics", { count: total }),
          ]
        : [t("resume")];
    const lines = [...intro.map(app), ...questionLines(question)];
    present(lines, lines.length - 1, true);
  }

  function skipIntro() {
    if (!question) return;
    speaker.cancel();
    setBubble(asks(question.question));
    setAsked(true);
  }

  function repeat() {
    if (attempt) {
      present(feedbackLines(attempt), 0, false, true);
    } else if (question) {
      const lines = questionLines(question);
      present(lines, lines.length - 1, true, true);
    }
  }

  function toggleReadAloud() {
    if (readAloud) {
      speaker.cancel();
      if (question && !attempt && !asked) {
        setBubble(asks(question.question));
        setAsked(true);
      }
    }
    setReadAloud(!readAloud);
  }

  function exit() {
    speaker.cancel();
    dictation.stop();
    router.push(exitHref);
  }

  function toggleDictation() {
    if (dictation.listening) return dictation.stop();
    speaker.cancel();
    setUsedVoice(true);
    dictation.start((text) => {
      if (!text) return;
      setTranscript((prev) =>
        (prev.trim() ? `${prev.trimEnd()} ${text}` : text).slice(0, MAX_ANSWER),
      );
    });
  }

  function handleError(err: unknown, fallback: string) {
    if (isApiError(err) && err.status === 401) {
      router.push(
        `/entrar?next=${encodeURIComponent(`/oral/sessao/${session.id}`)}`,
      );
      return;
    }
    if (gate.handle(err)) {
      setBlocked(true);
      return;
    }
    setError(isApiError(err) ? err.message : fallback);
  }

  async function submit() {
    if (!question || phase !== "answer") return;
    const text = transcript.trim();
    if (!text) return;
    dictation.stop();
    speaker.cancel();
    setError(null);
    setPhase("grading");
    setBubble(app(t("thinking")));
    const mode: OralAnswerMode = usedVoice ? "VOICE" : "TEXT";
    try {
      const result = await submitOralAnswer(session.id, {
        questionId: question.id,
        transcript: text,
        mode,
      });
      applyAttempt(question.id, result);
      setPhase("result");
      invalidate(session.setId);
      present(feedbackLines(result), 0, false);
    } catch (err) {
      setPhase("answer");
      setBubble(asks(question.question));
      if (isApiError(err) && err.code === "ORAL_ALREADY_ANSWERED") {
        // Respondida em outra aba: traz a correção que já existe.
        try {
          setSession(await fetchOralSession(session.id));
        } catch {
          // Fica como está; o erro abaixo explica.
        }
      }
      handleError(err, t("gradeError"));
    }
  }

  function applyAttempt(questionId: string, next: OralAttempt) {
    setSession((s) => ({
      ...s,
      questions: s.questions.map((q) =>
        q.id === questionId ? { ...q, attempt: next } : q,
      ),
    }));
  }

  async function dispute() {
    if (!question || !attempt || disputing) return;
    speaker.cancel();
    setError(null);
    setDisputing(true);
    setBubble(app(t("thinking")));
    try {
      const reviewed = await disputeOralAttempt(attempt.id);
      applyAttempt(question.id, reviewed);
      setDisputesLeft((n) => Math.max(0, n - 1));
      invalidate(session.setId);
      present(feedbackLines(reviewed), 0, false);
    } catch (err) {
      setBubble(asks(attempt.feedback));
      if (isApiError(err) && err.code === "ORAL_DISPUTE_LIMIT")
        setDisputesLeft(0);
      handleError(err, t("disputeError"));
    } finally {
      setDisputing(false);
    }
  }

  function next() {
    speaker.cancel();
    setError(null);
    setTranscript("");
    setUsedVoice(false);
    setPhase("answer");
    setAsked(false);
    const nextIndex = firstOpen(session.questions, index + 1);
    setIndex(nextIndex);
    const nextQuestion =
      nextIndex >= 0 ? session.questions[nextIndex] : undefined;
    if (!nextQuestion) {
      present([app(t("closing"))], 0, false);
      return;
    }
    const lines = [
      app(t(`transition.${pick(VARIANTS)}`)),
      ...questionLines(nextQuestion),
    ];
    present(lines, lines.length - 1, true);
  }

  async function newRound() {
    try {
      const s = await restart.mutateAsync({
        setId: session.setId,
        topic: session.topic,
        size: total,
      });
      router.push(`/oral/sessao/${s.id}`);
    } catch (err) {
      handleError(err, t("startError"));
    }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      void submit();
    }
  }

  const answered = useMemo(
    () => session.questions.filter((q) => q.attempt !== null),
    [session.questions],
  );
  const average = answered.length
    ? Math.round(
        answered.reduce((sum, q) => sum + (q.attempt?.score ?? 0), 0) /
          answered.length,
      )
    : null;

  return (
    <>
      <FocusBar
        title={session.setTitle}
        subtitle={subtitle}
        timeLabel={timeLabel}
        onExit={exit}
        mobile={
          summary
            ? { kind: "summary", onClose: exit }
            : { kind: "study", position: index + 1, total, done }
        }
      />

      <main className="flex-1 w-full max-w-[720px] mx-auto px-4 md:px-6 py-6 md:py-10 flex flex-col gap-6">
        {error ? (
          <p
            role="alert"
            className="m-0 px-3 py-2 rounded-md bg-danger-soft text-danger font-sans font-medium text-[13px] leading-[18px]"
          >
            {error}
          </p>
        ) : null}

        {blocked ? (
          <SubscriptionNotice what="study" />
        ) : summary ? (
          <section className="grid gap-6">
            <div>
              <OralProfessor
                speaking={speaker.speaking}
                audioLevel={speaker.voice === "cloud" ? voiceLevel : undefined}
                boardTitle={session.setTitle}
                boardSubtitle={t("summaryTitle")}
              />
              <ProfessorBubble text={bubble.text} lang={bubble.locale} />
            </div>
            <div className="grid gap-2 text-center justify-items-center">
              <h2 className="m-0 font-display font-bold text-title-1 text-ink">
                {t("summaryTitle")}
              </h2>
              <span className="font-display font-bold text-[56px] leading-none text-ink tabular-nums">
                {average === null ? "–" : f.percent(average)}
              </span>
              <span className="font-sans font-medium text-[14px] leading-5 text-ink-muted">
                {t("averageLabel")}
              </span>
            </div>
            <ol className="grid gap-2 m-0 p-0 list-none">
              {session.questions.map((q, i) => (
                <li
                  key={q.id}
                  className="flex items-start gap-3 p-4 rounded-lg border border-line bg-surface"
                >
                  <span className="font-sans font-bold text-[13px] leading-5 text-ink-muted tabular-nums">
                    {i + 1}
                  </span>
                  <p className="flex-1 m-0 font-sans font-medium text-[15px] leading-[22px] text-ink">
                    {q.question}
                  </p>
                  <span
                    className={cn(
                      "shrink-0 font-sans font-bold text-[15px] leading-[22px] tabular-nums",
                      q.attempt ? scoreTone(q.attempt.score) : "text-ink-muted",
                    )}
                  >
                    {q.attempt ? f.percent(q.attempt.score) : t("unanswered")}
                  </span>
                </li>
              ))}
            </ol>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-center gap-3">
              <ButtonLink href={exitHref} variant="secondary">
                {t("backToSet")}
              </ButtonLink>
              <Button
                onClick={newRound}
                loading={restart.isPending}
                loadingText={t("starting")}
              >
                {t("again")}
              </Button>
            </div>
          </section>
        ) : question ? (
          <>
            <div>
              <OralProfessor
                speaking={speaker.speaking}
                audioLevel={speaker.voice === "cloud" ? voiceLevel : undefined}
                boardTitle={session.setTitle}
                boardSubtitle={
                  (entered ? question.topic : null) ??
                  session.topic ??
                  t("allTopics")
                }
                badge={t("questionOf", { position: index + 1, total })}
              />
              <ProfessorBubble text={bubble.text} lang={bubble.locale}>
                {entered ? (
                  <div className="flex flex-wrap items-center gap-1 -mx-2 -mb-1 pt-1">
                    {speaker.supported ? (
                      <>
                        <Button
                          variant="ghost"
                          size="sm"
                          iconLeft={
                            <RotateCcw strokeWidth={1.75} className="size-4" />
                          }
                          onClick={repeat}
                          disabled={shownPhase === "grading" || disputing}
                        >
                          {t("repeat")}
                        </Button>
                        {speaker.speaking && !asked && !attempt ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            iconLeft={
                              <SkipForward
                                strokeWidth={1.75}
                                className="size-4"
                              />
                            }
                            onClick={skipIntro}
                          >
                            {t("skipIntro")}
                          </Button>
                        ) : null}
                        <button
                          type="button"
                          aria-pressed={readAloud}
                          aria-label={t("readAloud")}
                          onClick={toggleReadAloud}
                          className="ml-auto inline-flex shrink-0 items-center gap-[6px] h-control-sm px-3 rounded-full bg-transparent text-ink-muted font-sans font-semibold text-[13px] whitespace-nowrap cursor-pointer hover:bg-surface-2 hover:text-ink [&_svg]:size-4"
                        >
                          {readAloud ? (
                            <Volume2 aria-hidden strokeWidth={1.75} />
                          ) : (
                            <VolumeX aria-hidden strokeWidth={1.75} />
                          )}
                          <span aria-hidden className="max-sm:hidden">
                            {t("readAloud")}
                          </span>
                        </button>
                      </>
                    ) : null}
                  </div>
                ) : null}
              </ProfessorBubble>
              {speaker.blocked ? (
                <p
                  role="alert"
                  className="mt-3 mb-0 mx-2 md:mx-6 font-sans font-medium text-[13px] leading-[18px] text-warning"
                >
                  {t("soundBlocked")}
                </p>
              ) : null}
            </div>

            {!entered ? (
              <section className="grid gap-4 justify-items-center text-center">
                <div className="grid gap-1">
                  <h2 className="m-0 font-display font-bold text-title-2 text-ink">
                    {t("enterTitle")}
                  </h2>
                  <p className="m-0 max-w-[480px] font-sans font-medium text-[14px] leading-5 text-ink-muted text-pretty">
                    {t("enterHint")}
                  </p>
                </div>
                <Button
                  size="lg"
                  iconRight={
                    <ArrowRight strokeWidth={1.75} className="size-[18px]" />
                  }
                  onClick={enter}
                >
                  {done > 0 ? t("resumeButton") : t("enterButton")}
                </Button>
              </section>
            ) : shownPhase === "result" && attempt ? (
              <section className="grid gap-6">
                <OralResult attempt={attempt} />
                <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="grid gap-1">
                    <Button
                      variant="ghost"
                      iconLeft={
                        <Scale strokeWidth={1.75} className="size-[18px]" />
                      }
                      onClick={dispute}
                      disabled={attempt.reviewed || disputesLeft <= 0}
                      loading={disputing}
                      loadingText={t("disputing")}
                      className="justify-self-start"
                    >
                      {t("dispute")}
                    </Button>
                    <span className="px-5 font-sans font-medium text-[12px] leading-4 text-ink-muted">
                      {attempt.reviewed
                        ? t("disputeDone")
                        : t("disputesLeft", { count: disputesLeft })}
                    </span>
                  </div>
                  <Button
                    size="lg"
                    iconRight={
                      <ArrowRight strokeWidth={1.75} className="size-[18px]" />
                    }
                    onClick={next}
                    disabled={disputing}
                  >
                    {firstOpen(session.questions, index + 1) < 0
                      ? t("finish")
                      : t("next")}
                  </Button>
                </div>
              </section>
            ) : asked ? (
              <section
                className="grid gap-3 motion-safe:animate-[sn-fade-in_var(--dur-base)_ease-out]"
                aria-busy={shownPhase === "grading"}
              >
                <label
                  htmlFor="oral-answer"
                  className="font-sans font-semibold text-[14px] leading-5 text-ink"
                >
                  {t("answerLabel")}
                </label>
                <textarea
                  id="oral-answer"
                  rows={6}
                  maxLength={MAX_ANSWER}
                  value={transcript}
                  placeholder={
                    dictation.supported
                      ? t("answerPlaceholder")
                      : t("answerPlaceholderText")
                  }
                  onChange={(e) => setTranscript(e.target.value)}
                  onKeyDown={onKeyDown}
                  disabled={shownPhase === "grading"}
                  className={cn(cardTextareaClass, "text-[16px] leading-6")}
                />
                {dictation.supported && questionLocale !== locale ? (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <span className="font-sans font-medium text-[13px] leading-[18px] text-ink-muted">
                      {t("micLanguage")}
                    </span>
                    <Chips group="radio" label={t("micLanguage")}>
                      {[questionLocale, locale].map((l) => (
                        <Chip
                          key={l}
                          role="radio"
                          lang={l}
                          selected={micLocale === l}
                          disabled={shownPhase === "grading"}
                          onClick={() => {
                            dictation.stop();
                            setMicLocale(l);
                          }}
                        >
                          {oralLanguageLabel(l)}
                        </Chip>
                      ))}
                    </Chips>
                  </div>
                ) : null}
                {dictation.listening ? (
                  <p
                    aria-live="polite"
                    className="flex items-center gap-2 m-0 font-sans font-medium text-[13px] leading-[18px] text-ink-muted"
                  >
                    <span
                      aria-hidden
                      className="size-2 rounded-full bg-danger animate-pulse motion-reduce:animate-none"
                    />
                    {dictation.interim || t("listening")}
                  </p>
                ) : dictation.error ? (
                  <p
                    role="alert"
                    className="m-0 font-sans font-medium text-[13px] leading-[18px] text-warning"
                  >
                    {dictation.error === "denied"
                      ? t("micDenied")
                      : t("micError")}
                  </p>
                ) : !dictation.supported ? (
                  <p className="m-0 font-sans font-medium text-[13px] leading-[18px] text-ink-muted">
                    {t("noSpeech")}
                  </p>
                ) : null}

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  {dictation.supported ? (
                    <Button
                      variant={dictation.listening ? "danger" : "secondary"}
                      size="lg"
                      iconLeft={
                        dictation.listening ? (
                          <Square strokeWidth={1.75} className="size-[18px]" />
                        ) : (
                          <Mic strokeWidth={1.75} className="size-5" />
                        )
                      }
                      onClick={toggleDictation}
                      disabled={shownPhase === "grading"}
                      className={
                        dictation.listening ? "border-danger" : undefined
                      }
                    >
                      {dictation.listening ? t("stopRecording") : t("speak")}
                    </Button>
                  ) : (
                    <span className="max-sm:hidden" />
                  )}
                  <Button
                    size="lg"
                    iconLeft={
                      <Send strokeWidth={1.75} className="size-[18px]" />
                    }
                    onClick={submit}
                    disabled={!transcript.trim() || shownPhase === "grading"}
                    loading={shownPhase === "grading"}
                    loadingText={t("grading")}
                  >
                    {t("send")}
                  </Button>
                </div>
              </section>
            ) : null}
          </>
        ) : null}
      </main>
    </>
  );
}

function scoreTone(score: number) {
  const v = verdictOf(score);
  return v === "great" || v === "good"
    ? "text-success"
    : v === "partial"
      ? "text-warning"
      : "text-danger";
}
