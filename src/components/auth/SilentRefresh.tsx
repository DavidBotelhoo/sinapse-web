"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { refreshOnce } from "@/lib/api/client";

/**
 * Quem chega em /entrar sem o cookie de acesso (dura 15 minutos) pode ainda ter o de renovação
 * (30 dias). Ele só vai para `/v1/auth` da API, então nem o proxy nem esta página no servidor o
 * enxergam: quem renova é o navegador. Tenta uma vez e, se der certo, segue para onde a pessoa
 * ia, sem pedir a senha. Se não der (saiu, sessão vencida ou revogada), fica no login.
 */
export function SilentRefresh({ next }: { next: string }) {
  const router = useRouter();

  useEffect(() => {
    let active = true;
    // refreshOnce junta chamadas ao mesmo tempo (o efeito roda duas vezes no modo estrito):
    // um token de renovação usado duas vezes faz a API encerrar todas as sessões.
    void refreshOnce().then((ok) => {
      if (ok && active) router.replace(next);
    });
    return () => {
      active = false;
    };
  }, [router, next]);

  return null;
}
