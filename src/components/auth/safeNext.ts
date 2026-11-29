/**
 * Para onde ir depois de entrar (o `?next=` que o proxy põe em /entrar). Só caminhos deste
 * site: "/..." sim; "//outro.site" e "/\outro.site" (o navegador lê como outro domínio) não.
 */
export function safeNext(next: string | null | undefined, fallback = "/inicio"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return fallback;
  }
  return next;
}
