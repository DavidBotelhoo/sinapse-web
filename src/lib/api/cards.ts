"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { api } from "./client";
import type { components } from "./schema";

export type CardItem = components["schemas"]["CardItemDto"];
export type CardStatus = CardItem["status"];
export type CardListResponse = components["schemas"]["CardListResponseDto"];
export type CardListCounts = components["schemas"]["CardListCountsDto"];

export type CardImage = components["schemas"]["CardImageDto"];

/** Card novo: a pergunta pode ficar vazia se tiver imagem. */
export type NewCardInput = {
  question: string;
  answer: string;
  questionImageId?: string | null;
  answerImageId?: string | null;
};

export type CardListFilterStatus = "all" | "due" | "new" | "mastered";

export type CardListFilters = {
  deckId: string;
  status: CardListFilterStatus;
  q: string;
};

export function cardsKey(filters: CardListFilters) {
  return ["cards", filters.deckId, { status: filters.status, q: filters.q }] as const;
}

export function useCardsQuery(filters: CardListFilters, enabled = true) {
  return useInfiniteQuery<
    CardListResponse,
    Error,
    InfiniteData<CardListResponse>,
    ReturnType<typeof cardsKey>,
    string | null
  >({
    queryKey: cardsKey(filters),
    enabled,
    initialPageParam: null,
    queryFn: async ({ pageParam }) => {
      const { data } = await api.GET("/v1/decks/{id}/cards", {
        params: {
          path: { id: filters.deckId },
          query: {
            status: filters.status,
            q: filters.q.trim() ? filters.q.trim() : undefined,
            cursor: pageParam ?? undefined,
            limit: 20,
          },
        },
      });
      if (!data) throw new Error("GET cards vazio");
      return data;
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
}

export function useCreateCard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ deckId, ...card }: NewCardInput & { deckId: string }) => {
      const { data } = await api.POST("/v1/decks/{id}/cards", {
        params: { path: { id: deckId } },
        body: card,
      });
      if (!data) throw new Error("criar card vazio");
      return { deckId, card: data };
    },
    onSuccess: ({ deckId }) => {
      qc.invalidateQueries({ queryKey: ["cards", deckId] });
      qc.invalidateQueries({ queryKey: ["deck", deckId] });
    },
  });
}

/**
 * Vários cards escritos à mão ("Adicionar mais cards"). A API cria um por vez; manda em sequência
 * para manter a ordem e avisa cada card criado em `onCreated`, para quem chamou saber até onde foi
 * se algum falhar no meio. Atualiza a lista e o deck uma vez só, no fim.
 */
export function useCreateCards() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      deckId,
      cards,
      onCreated,
    }: {
      deckId: string;
      cards: ReadonlyArray<NewCardInput>;
      onCreated?: (count: number) => void;
    }) => {
      let created = 0;
      try {
        for (const card of cards) {
          const { data } = await api.POST("/v1/decks/{id}/cards", {
            params: { path: { id: deckId } },
            body: card,
          });
          if (!data) throw new Error("criar card vazio");
          created += 1;
          onCreated?.(created);
        }
      } finally {
        if (created > 0) {
          void qc.invalidateQueries({ queryKey: ["cards", deckId] });
          void qc.invalidateQueries({ queryKey: ["deck", deckId] });
        }
      }
      return { deckId, created };
    },
  });
}

export function useUpdateCard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      deckId,
      id,
      ...changes
    }: {
      deckId: string;
      id: string;
      question?: string;
      answer?: string;
      /** null tira a imagem; ausente, não muda. */
      questionImageId?: string | null;
      answerImageId?: string | null;
    }) => {
      const body: components["schemas"]["UpdateCardDto"] = {};
      if (changes.question !== undefined) body.question = changes.question;
      if (changes.answer !== undefined) body.answer = changes.answer;
      if (changes.questionImageId !== undefined) body.questionImageId = changes.questionImageId;
      if (changes.answerImageId !== undefined) body.answerImageId = changes.answerImageId;
      const { data } = await api.PATCH("/v1/cards/{id}", {
        params: { path: { id } },
        body,
      });
      if (!data) throw new Error("atualizar card vazio");
      return { deckId, card: data };
    },
    onSuccess: ({ deckId }) => {
      qc.invalidateQueries({ queryKey: ["cards", deckId] });
    },
  });
}

export function useDeleteCard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ deckId, id }: { deckId: string; id: string }) => {
      await api.DELETE("/v1/cards/{id}", { params: { path: { id } } });
      return { deckId, id };
    },
    onSuccess: ({ deckId }) => {
      qc.invalidateQueries({ queryKey: ["cards", deckId] });
      qc.invalidateQueries({ queryKey: ["deck", deckId] });
    },
  });
}

/**
 * Envia uma imagem de card (solta até um card usar o id). Erros chegam como ApiError, com a
 * renovação de sessão do cliente.
 */
export async function uploadCardImage(file: File): Promise<CardImage> {
  const form = new FormData();
  form.append("file", file);
  // Com FormData, o navegador define o Content-Type com o boundary.
  const { data } = await api.POST("/v1/card-images", { body: form as unknown as { file: string } });
  if (!data) throw new Error("POST /v1/card-images vazio");
  return data;
}
