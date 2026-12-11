import { NextResponse, type NextRequest } from "next/server";

// Sem o cookie de acesso (dura 15 minutos), manda para /entrar com o destino em ?next=. Lá o
// navegador tenta renovar a sessão antes de pedir a senha (SilentRefresh): o cookie de
// renovação só vai para /v1/auth da API, então este proxy não o vê nem pode renovar aqui.
export function proxy(request: NextRequest) {
  const hasSession = request.cookies.has("sn_access");
  if (hasSession) return NextResponse.next();

  const url = request.nextUrl;
  const redirectUrl = new URL("/entrar", url);
  const next = url.pathname + url.search;
  if (next && next !== "/") {
    redirectUrl.searchParams.set("next", next);
  }
  return NextResponse.redirect(redirectUrl);
}

export const config = {
  matcher: [
    "/inicio",
    "/estudar/:path*",
    "/flashcards/:path*",
    "/oral/:path*",
    "/comunidade/:path*",
    "/perfil/:path*",
  ],
};
