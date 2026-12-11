"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import type { components } from "./schema";

export type OralImportDetail = components["schemas"]["OralImportDetailDto"];
export type OralImportQuestion = components["schemas"]["OralImportQuestionDto"];
export type OralSetSummary = components["schemas"]["OralSetSummaryDto"];
export type OralSetDetail = components["schemas"]["OralSetDetailDto"];
export type OralTopicMastery = components["schemas"]["OralTopicMasteryDto"];
export type CreateOralSetInput = components["schemas"]["CreateOralSetDto"];
export type OralSession = components["schemas"]["OralSessionDto"];
export type OralSessionQuestion = components["schemas"]["OralSessionQuestionDto"];
export type OralAttempt = components["schemas"]["OralAttemptDto"];
export type OralAnswerMode = OralAttempt["mode"];
export type OralLanguage = components["schemas"]["OralLanguage"];
export type StartOralSessionInput = components["schemas"]["StartOralSessionDto"];

export const oralSetsKey = ["oral", "sets"] as const;
export const oralSetKey = (id: string) => ["oral", "set", id] as const;

export function useOralSets() {
  return useQuery<OralSetSummary[]>({
    queryKey: oralSetsKey,
    queryFn: async () => {
      const { data } = await api.GET("/v1/oral/sets");
      return data ?? [];
    },
  });
}

export function useOralSet(id: string, initialData?: OralSetDetail) {
  return useQuery<OralSetDetail>({
    queryKey: oralSetKey(id),
    initialData,
    queryFn: async () => {
      const { data } = await api.GET("/v1/oral/sets/{id}", { params: { path: { id } } });
      if (!data) throw new Error("conjunto vazio");
      return data;
    },
  });
}

/** Envia o arquivo do oral: a leitura segue na fila da API, acompanhada por `waitForOralImport`. */
export async function createOralImport(file: File): Promise<{ id: string }> {
  // Pelo `api` (e não um fetch solto) para o 401 renovar a sessão e repetir o envio.
  const form = new FormData();
  form.append("file", file);
  const { data } = await api.POST("/v1/oral/imports", { body: form as unknown as { file: string } });
  if (!data) throw new Error("POST /v1/oral/imports vazio");
  return data;
}

function sleep(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(signal.reason);
      },
      { once: true },
    );
  });
}

/** Acompanha a leitura até READY ou FAILED; `onUpdate` recebe cada consulta (a barra de progresso). */
export async function waitForOralImport(
  id: string,
  signal: AbortSignal,
  onUpdate: (detail: OralImportDetail) => void,
): Promise<OralImportDetail> {
  for (;;) {
    const { data } = await api.GET("/v1/oral/imports/{id}", { params: { path: { id } }, signal });
    signal.throwIfAborted();
    if (!data) throw new Error("import vazio");
    onUpdate(data);
    if (data.status === "READY" || data.status === "FAILED") return data;
    await sleep(1_500, signal);
  }
}

export function useCreateOralSet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateOralSetInput): Promise<OralSetDetail> => {
      const { data } = await api.POST("/v1/oral/sets", { body: input });
      if (!data) throw new Error("criar conjunto vazio");
      return data;
    },
    onSuccess: (set) => {
      qc.setQueryData(oralSetKey(set.id), set);
      void qc.invalidateQueries({ queryKey: oralSetsKey });
    },
  });
}

export function useDeleteOralSet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.DELETE("/v1/oral/sets/{id}", { params: { path: { id } } });
    },
    onSuccess: (_, id) => {
      qc.removeQueries({ queryKey: oralSetKey(id) });
      void qc.invalidateQueries({ queryKey: oralSetsKey });
    },
  });
}

export function useStartOralSession() {
  return useMutation({
    mutationFn: async (input: StartOralSessionInput): Promise<OralSession> => {
      const { data } = await api.POST("/v1/oral/sessions", { body: input });
      if (!data) throw new Error("criar sessão vazio");
      return data;
    },
  });
}

export async function submitOralAnswer(
  sessionId: string,
  body: components["schemas"]["SubmitOralAnswerDto"],
): Promise<OralAttempt> {
  const { data } = await api.POST("/v1/oral/sessions/{id}/answers", {
    params: { path: { id: sessionId } },
    body,
  });
  if (!data) throw new Error("resposta vazia");
  return data;
}

export async function disputeOralAttempt(attemptId: string): Promise<OralAttempt> {
  const { data } = await api.POST("/v1/oral/attempts/{id}/dispute", { params: { path: { id: attemptId } } });
  if (!data) throw new Error("contestação vazia");
  return data;
}

/**
 * A voz do professor gerada na API (MP3). `null` quando a API não tem voz para dar (sem
 * credencial, cota do mês gasta ou Google fora do ar): aí vale a voz do navegador.
 */
export async function fetchOralSpeech(
  sessionId: string,
  text: string,
  language: OralLanguage,
  signal?: AbortSignal,
): Promise<Blob | null> {
  const { data, response } = await api.POST("/v1/oral/sessions/{id}/speech", {
    params: { path: { id: sessionId } },
    body: { text, language },
    parseAs: "blob",
    ...(signal ? { signal } : {}),
  });
  if (response.status === 204) return null;
  // Erro passageiro (limite por minuto, rede): só esta fala vai pelo navegador.
  if (!response.ok || !data || data.size === 0) throw new Error(`voz da API: ${response.status}`);
  return data;
}

export async function fetchOralSession(sessionId: string): Promise<OralSession> {
  const { data } = await api.GET("/v1/oral/sessions/{id}", { params: { path: { id: sessionId } } });
  if (!data) throw new Error("sessão vazia");
  return data;
}

/** Depois de responder: o domínio do conjunto e da lista mudou. */
export function useInvalidateOral() {
  const qc = useQueryClient();
  return (setId: string) => {
    void qc.invalidateQueries({ queryKey: oralSetKey(setId) });
    void qc.invalidateQueries({ queryKey: oralSetsKey });
  };
}
