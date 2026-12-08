"use client";

import { useEffect, useRef, useState } from "react";
import { useCreateImport, waitForImport, type ImportDetail } from "@/lib/api/imports";

export type DeckFile = {
  key: string;
  file: File;
  /** Só depois de o envio terminar. */
  importId: string | null;
  /** Última leitura do arquivo (progresso, contagem, falha). */
  detail?: ImportDetail;
};

let fileSeq = 0;

/**
 * Os arquivos da tela Criar deck: cada um é enviado e acompanhado até a leitura terminar, sem
 * travar os outros. Quando um fica pronto, `onReady` recebe os pares para virarem cards; quando o
 * envio ou a leitura falham por erro da API, `onError` recebe o erro e o arquivo sai da lista (a
 * falha de leitura, FAILED, fica na lista com o aviso, para a pessoa tirar).
 */
export function useDeckFiles({
  onReady,
  onError,
}: {
  onReady: (file: DeckFile, detail: ImportDetail) => void;
  onError: (err: unknown) => void;
}) {
  const [files, setFiles] = useState<DeckFile[]>([]);
  const createImport = useCreateImport();
  const controllers = useRef(new Map<string, AbortController>());
  // Os callbacks mudam a cada render; a espera de um arquivo dura vários.
  const callbacks = useRef({ onReady, onError });
  useEffect(() => {
    callbacks.current = { onReady, onError };
  });

  // Tela fechada: para de acompanhar as leituras.
  useEffect(() => {
    const map = controllers.current;
    return () => map.forEach((c) => c.abort());
  }, []);

  function patch(key: string, change: Partial<DeckFile>) {
    setFiles((fs) => fs.map((f) => (f.key === key ? { ...f, ...change } : f)));
  }

  async function add(file: File) {
    fileSeq += 1;
    const key = `file-${fileSeq}`;
    const controller = new AbortController();
    controllers.current.set(key, controller);
    setFiles((fs) => [...fs, { key, file, importId: null }]);
    try {
      const created = await createImport.mutateAsync(file);
      controller.signal.throwIfAborted();
      patch(key, { importId: created.id });
      const detail = await waitForImport(created.id, controller.signal, (d) => patch(key, { detail: d }));
      if (detail.status === "READY") callbacks.current.onReady({ key, file, importId: created.id, detail }, detail);
    } catch (err) {
      if (controller.signal.aborted) return;
      setFiles((fs) => fs.filter((f) => f.key !== key));
      callbacks.current.onError(err);
    } finally {
      controllers.current.delete(key);
    }
  }

  function remove(key: string) {
    controllers.current.get(key)?.abort();
    controllers.current.delete(key);
    setFiles((fs) => fs.filter((f) => f.key !== key));
  }

  return { files, add, remove };
}
