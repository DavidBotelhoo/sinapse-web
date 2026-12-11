import type { CreateOralSetInput, OralImportQuestion } from "@/lib/api/oral";

/** Limites da API (CreateOralQuestionDto). */
export const MAX_POINTS = 10;
export const MAX_POINT_LENGTH = 300;

/** Uma pergunta da prévia, editável antes de criar o conjunto. Os pontos ficam um por linha. */
export type QuestionDraft = {
  key: string;
  fileKey: string;
  topic: string;
  question: string;
  answer: string;
  points: string;
  aiGenerated: boolean;
  open: boolean;
};

let seq = 0;

export function draftFromImport(q: OralImportQuestion, fileKey: string): QuestionDraft {
  seq += 1;
  return {
    key: `q-${seq}`,
    fileKey,
    topic: q.topic ?? "",
    question: q.question,
    answer: q.answer,
    points: q.points.join("\n"),
    aiGenerated: q.aiGenerated,
    open: false,
  };
}

/** Os pontos como a API recebe: sem marcador de lista, sem linhas vazias, até 10. */
export function pointsOf(draft: QuestionDraft): string[] {
  return draft.points
    .split("\n")
    .map((line) => line.replace(/^\s*(?:[-•*–—]|\d{1,2}\s*[).])\s*/, "").trim())
    .filter(Boolean)
    .slice(0, MAX_POINTS)
    .map((p) => p.slice(0, MAX_POINT_LENGTH));
}

export function isIncomplete(draft: QuestionDraft): boolean {
  return !draft.question.trim() || !draft.answer.trim() || pointsOf(draft).length === 0;
}

export function toCreateQuestion(draft: QuestionDraft): CreateOralSetInput["questions"][number] {
  return {
    topic: draft.topic.trim() || null,
    question: draft.question.trim(),
    answer: draft.answer.trim(),
    points: pointsOf(draft),
    aiGenerated: draft.aiGenerated,
  };
}
