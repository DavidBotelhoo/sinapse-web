"use client";

import createClient, { type Middleware } from "openapi-fetch";
import type { paths } from "./schema";
import { ApiError, API_URL, type ApiErrorBody } from "./base";

type ErrorBody = { error: ApiErrorBody };

let pendingRefresh: Promise<boolean> | null = null;

// Uma renovação por vez: o token de renovação muda a cada uso, e usar o mesmo duas vezes faz
// a API encerrar todas as sessões da pessoa. Também usada em /entrar (SilentRefresh).
export async function refreshOnce(): Promise<boolean> {
  if (!pendingRefresh) {
    pendingRefresh = (async () => {
      try {
        const res = await fetch(`${API_URL}/v1/auth/refresh`, {
          method: "POST",
          credentials: "include",
        });
        return res.ok;
      } catch {
        return false;
      }
    })().finally(() => {
      pendingRefresh = null;
    });
  }
  return pendingRefresh;
}

const NO_REFRESH_PATHS = new Set(["/v1/auth/refresh", "/v1/auth/login", "/v1/auth/logout"]);

async function parseErrorBody(response: Response): Promise<ApiErrorBody> {
  try {
    const data = (await response.clone().json()) as ErrorBody | ApiErrorBody;
    if (data && typeof data === "object" && "error" in data && data.error) {
      return data.error;
    }
    if (data && typeof data === "object" && "code" in data) {
      return data as ApiErrorBody;
    }
  } catch {
    // ignora
  }
  return {
    code: "UNKNOWN",
    message: response.statusText || "Erro inesperado.",
  };
}

// Cópia de cada requisição com corpo, guardada antes do envio: o fetch consome o corpo da
// Request, e depois disso `request.clone()` falha ("body already used"). Vale para JSON e
// para os envios de arquivo com FormData (POST /v1/imports, POST /v1/me/avatar).
const pendingRetries = new Map<string, Request>();

// Um middleware só para renovar e para lançar o erro. Com dois, a ordem importa: o openapi-fetch
// roda os `onResponse` na ordem inversa do `use()`, e o de erro lançava o 401 antes do de renovação.
const authAndErrorMiddleware: Middleware = {
  onRequest({ request, id }) {
    if (request.body) pendingRetries.set(id, request.clone());
    return undefined;
  },
  async onResponse({ request, response, id }) {
    const saved = pendingRetries.get(id);
    pendingRetries.delete(id);

    let final = response;
    if (response.status === 401 && !NO_REFRESH_PATHS.has(new URL(request.url).pathname)) {
      // A clone mantém método, cabeçalhos, `credentials: "include"` e o `signal`.
      if (await refreshOnce()) final = await fetch(saved ?? request.clone());
    }

    if (!final.ok) throw new ApiError(final.status, await parseErrorBody(final));
    return final === response ? undefined : final;
  },
  onError({ id }) {
    pendingRetries.delete(id);
    return undefined;
  },
};

export const api = createClient<paths>({
  baseUrl: API_URL,
  credentials: "include",
});

api.use(authAndErrorMiddleware);
