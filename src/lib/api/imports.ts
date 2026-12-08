"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { API_URL, ApiError } from "./base";
import { api } from "./client";
import type { components } from "./schema";

export type ImportDetail = components["schemas"]["ImportDetailDto"];
export type ImportCreated = components["schemas"]["ImportCreatedDto"];
export type ImportPair = components["schemas"]["ImportPairDto"];
export type ImportStatus = ImportDetail["status"];

async function parseErrorBody(response: Response) {
  try {
    const data = (await response.clone().json()) as { error?: { code: string; message: string; fields?: Record<string, string> } };
    if (data.error) return data.error;
  } catch {
    // ignore
  }
  return { code: "UNKNOWN", message: response.statusText || "Erro inesperado." };
}

export function useCreateImport() {
  return useMutation({
    mutationFn: async (file: File): Promise<ImportCreated> => {
      // openapi-fetch não trata multipart elegantemente; vou direto no fetch
      const form = new FormData();
      form.append("file", file);
      const res = await fetch(`${API_URL}/v1/imports`, {
        method: "POST",
        body: form,
        credentials: "include",
      });
      if (!res.ok) {
        const body = await parseErrorBody(res);
        throw new ApiError(res.status, body);
      }
      return (await res.json()) as ImportCreated;
    },
  });
}

export function useImportQuery(id: string | null) {
  return useQuery<ImportDetail>({
    queryKey: ["import", id],
    enabled: Boolean(id),
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data) return 1_000;
      if (data.status === "PENDING" || data.status === "PROCESSING") return 1_000;
      return false;
    },
    queryFn: async () => {
      const { data } = await api.GET("/v1/imports/{id}", { params: { path: { id: id! } } });
      if (!data) throw new Error("import vazio");
      return data;
    },
  });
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

/**
 * Acompanha a leitura de um arquivo até ficar pronta (READY) ou falhar (FAILED), chamando
 * `onUpdate` a cada consulta (a barra de progresso). Para a tela que soma vários arquivos: lá
 * cada um vira cards quando termina, então a espera fica no evento e não num efeito.
 * Cancelar o `signal` (arquivo removido, tela fechada) interrompe com o motivo do abort.
 */
export async function waitForImport(
  id: string,
  signal: AbortSignal,
  onUpdate: (detail: ImportDetail) => void,
): Promise<ImportDetail> {
  for (;;) {
    const { data } = await api.GET("/v1/imports/{id}", { params: { path: { id } }, signal });
    signal.throwIfAborted();
    if (!data) throw new Error("import vazio");
    onUpdate(data);
    if (data.status === "READY" || data.status === "FAILED") return data;
    await sleep(1_000, signal);
  }
}
