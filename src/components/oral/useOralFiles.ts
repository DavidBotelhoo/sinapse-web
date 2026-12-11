"use client";

import { useEffect, useRef, useState } from "react";
import { createOralImport, waitForOralImport, type OralImportDetail } from "@/lib/api/oral";

export type OralFile = {
  key: string;
  file: File;
  /** Só depois de o envio terminar. */
  importId: string | null;
  detail?: OralImportDetail;
};

let fileSeq = 0;

/**
 * Os arquivos da tela Novo conjunto (o mesmo jeito de `useDeckFiles`): cada um é enviado e
 * acompanhado até a leitura terminar. Pronto, `onReady` recebe as perguntas; erro da API no envio
 * ou na consulta, `onError` recebe o erro e o arquivo sai da lista. A falha de leitura (FAILED)
 * fica na lista com o aviso, para a pessoa tirar.
 */
export function useOralFiles({
  onReady,
  onError,
}: {
  onReady: (file: OralFile, detail: OralImportDetail) => void;
  onError: (err: unknown) => void;
}) {
  const [files, setFiles] = useState<OralFile[]>([]);
  const controllers = useRef(new Map<string, AbortController>());
  const callbacks = useRef({ onReady, onError });
  useEffect(() => {
    callbacks.current = { onReady, onError };
  });

  useEffect(() => {
    const map = controllers.current;
    return () => map.forEach((c) => c.abort());
  }, []);

  function patch(key: string, change: Partial<OralFile>) {
    setFiles((fs) => fs.map((f) => (f.key === key ? { ...f, ...change } : f)));
  }

  async function add(file: File) {
    fileSeq += 1;
    const key = `oral-file-${fileSeq}`;
    const controller = new AbortController();
    controllers.current.set(key, controller);
    setFiles((fs) => [...fs, { key, file, importId: null }]);
    try {
      const created = await createOralImport(file);
      controller.signal.throwIfAborted();
      patch(key, { importId: created.id });
      const detail = await waitForOralImport(created.id, controller.signal, (d) => patch(key, { detail: d }));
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
