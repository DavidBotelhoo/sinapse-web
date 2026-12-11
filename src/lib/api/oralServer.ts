import "server-only";

import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { createServerClient } from "./serverClient";
import { isApiError } from "./base";
import type { components } from "./schema";

type OralSetDetail = components["schemas"]["OralSetDetailDto"];
type OralSession = components["schemas"]["OralSessionDto"];

/** Id que não é UUID volta 400; de outra pessoa ou inexistente, 404. */
function onError(err: unknown): never {
  if (isApiError(err) && (err.status === 404 || err.status === 400)) notFound();
  if (isApiError(err) && err.status === 401) redirect("/entrar");
  throw err;
}

/** `cache`: a página e o título (generateMetadata) buscam uma vez só. */
export const getOralSet = cache(async function getOralSet(id: string): Promise<OralSetDetail> {
  const client = await createServerClient();
  try {
    const { data } = await client.GET("/v1/oral/sets/{id}", { params: { path: { id } } });
    if (!data) throw new Error("conjunto vazio");
    return data;
  } catch (err) {
    onError(err);
  }
});

export async function getOralSession(id: string): Promise<OralSession> {
  const client = await createServerClient();
  try {
    const { data } = await client.GET("/v1/oral/sessions/{id}", { params: { path: { id } } });
    if (!data) throw new Error("sessão vazia");
    return data;
  } catch (err) {
    onError(err);
  }
}
