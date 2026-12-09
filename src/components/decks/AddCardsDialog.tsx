"use client";

import { useState } from "react";
import { flushSync } from "react-dom";
import { FileUp, PenLine } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { FileDrop, type FileDropState } from "@/components/ui/FileDrop";
import { SegmentedTabs } from "@/components/ui/SegmentedTabs";
import { ImportFileCard } from "./ImportFileCard";
import { ImportPreviewList } from "./ImportPreviewList";
import {
  ManualCardsEditor,
  draftComplete,
  draftHasText,
  draftToCard,
  draftsUploading,
  focusDraft,
  newDraft,
  type CardDraft,
} from "./ManualCardsEditor";
import { useCreateImport, useImportQuery } from "@/lib/api/imports";
import { useAppendImport } from "@/lib/api/decks";
import { useCreateCards } from "@/lib/api/cards";
import { isApiError } from "@/lib/api/base";
import { SubscriptionNotice } from "@/components/billing/SubscriptionNotice";
import { useAccessGate } from "@/components/billing/useAccessGate";
import { useTranslations } from "next-intl";

type Mode = "manual" | "file";

export type AddCardsDialogProps = {
  open: boolean;
  deckId: string;
  onClose: () => void;
};

export function AddCardsDialog(props: AddCardsDialogProps) {
  if (!props.open) return null;
  return <AddCardsDialogBody {...props} />;
}

/**
 * "Adicionar mais cards" no detalhe do deck: escrever quantos cards quiser de uma vez, ou importar
 * outro PDF/Word. Os dois modos ficam montados (só o ativo aparece), então trocar de aba não perde
 * o que foi escrito nem o arquivo escolhido.
 */
function AddCardsDialogBody({ deckId, onClose }: AddCardsDialogProps) {
  const t = useTranslations("decks");
  const tCommon = useTranslations("common");
  const [mode, setMode] = useState<Mode>("manual");

  // Escrever
  const [drafts, setDrafts] = useState<CardDraft[]>(() => [newDraft()]);
  const [manualError, setManualError] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const createCards = useCreateCards();

  // Importar arquivo
  const [file, setFile] = useState<File | null>(null);
  const [importId, setImportId] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const createImport = useCreateImport();
  const importQuery = useImportQuery(importId);
  const appendImport = useAppendImport();
  // Sem assinatura ativa: o aviso fica no lugar da área de importar (a API só exige assinatura
  // para importar; escrever cards à mão continua liberado).
  const gate = useAccessGate();

  const busy = createCards.isPending || appendImport.isPending;
  const manualDirty = drafts.some(draftHasText);
  const readyCount = drafts.filter(draftComplete).length;
  const uploading = draftsUploading(drafts);

  // Clicar fora ou apertar Esc não fecha com cards escritos (nem no meio do envio): só "Cancelar".
  function softClose() {
    if (busy || manualDirty) return;
    onClose();
  }

  async function submitManual() {
    const marked = drafts.map((d) => ({ ...d, invalid: draftHasText(d) && !draftComplete(d) }));
    const firstInvalid = marked.find((d) => d.invalid);
    if (firstInvalid) {
      flushSync(() => {
        setDrafts(marked);
        setManualError(null);
      });
      focusDraft(firstInvalid.key, firstInvalid.question.trim() || firstInvalid.questionImage ? "answer" : "question");
      return;
    }
    const toSend = drafts.filter(draftComplete);
    if (toSend.length === 0) return;

    setManualError(null);
    setProgress({ done: 0, total: toSend.length });
    let done = 0;
    try {
      await createCards.mutateAsync({
        deckId,
        cards: toSend.map(draftToCard),
        onCreated: (n) => {
          done = n;
          setProgress({ done: n, total: toSend.length });
        },
      });
      onClose();
    } catch (err) {
      setProgress(null);
      // Os que já foram criados saem da lista; ficam só os que faltam, para tentar de novo.
      const saved = new Set(toSend.slice(0, done).map((d) => d.key));
      setDrafts((prev) => {
        const rest = prev.filter((d) => !saved.has(d.key));
        return rest.length > 0 ? rest : [newDraft()];
      });
      const reason = isApiError(err) ? err.message : t("addError");
      setManualError(done > 0 ? t("addPartial", { count: done, reason }) : reason);
    }
  }

  async function onPickFile(f: File) {
    setFile(f);
    setFileError(null);
    try {
      const created = await createImport.mutateAsync(f);
      setImportId(created.id);
    } catch (err) {
      setFile(null);
      if (gate.handle(err)) return;
      setFileError(isApiError(err) ? err.message : t("uploadError"));
    }
  }

  function removeFile() {
    setFile(null);
    setImportId(null);
    setFileError(null);
  }

  async function confirmImport() {
    if (!importId) return;
    setFileError(null);
    try {
      await appendImport.mutateAsync({ deckId, importId });
      onClose();
    } catch (err) {
      if (gate.handle(err)) return removeFile();
      setFileError(isApiError(err) ? err.message : t("importError"));
    }
  }

  const importDetail = importQuery.data;
  const ready = importDetail?.status === "READY";
  const dropState: FileDropState = file ? { kind: "readOk", file, summary: "" } : { kind: "idle" };
  const importCount = importDetail?.pairsFound
    ? importDetail.pairsFound - (importDetail.pairsMissingAnswer ?? 0)
    : 0;

  const error = mode === "manual" ? manualError : fileError;

  return (
    <Dialog
      open
      onClose={softClose}
      title={t("addMore")}
      description={t("addMoreBody")}
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            {tCommon("cancel")}
          </Button>
          {mode === "manual" ? (
            <Button
              variant="primary"
              onClick={submitManual}
              disabled={!manualDirty || busy || uploading}
              loading={createCards.isPending}
              loadingText={
                progress
                  ? t("addingProgress", { current: Math.min(progress.done + 1, progress.total), total: progress.total })
                  : t("adding")
              }
            >
              {t("addCards", { count: readyCount })}
            </Button>
          ) : (
            <Button
              variant="primary"
              onClick={confirmImport}
              disabled={!ready || gate.blocked || busy}
              loading={appendImport.isPending}
              loadingText={t("importing")}
            >
              {t("importCards", { count: importCount })}
            </Button>
          )}
        </>
      }
    >
      <SegmentedTabs<Mode>
        value={mode}
        onChange={setMode}
        variant="block"
        ariaLabel={t("addHow")}
        items={[
          { value: "manual", label: t("addModeWrite"), icon: <PenLine strokeWidth={1.75} /> },
          { value: "file", label: t("addModeFile"), icon: <FileUp strokeWidth={1.75} /> },
        ]}
      />

      {error ? (
        <p
          role="alert"
          className="m-0 px-3 py-2 rounded-md bg-danger-soft text-danger font-sans font-medium text-[13px] leading-[18px]"
        >
          {error}
        </p>
      ) : null}

      <div role="tabpanel" aria-label={t("addModeWrite")} hidden={mode !== "manual"}>
        <ManualCardsEditor drafts={drafts} onChange={setDrafts} disabled={busy} />
      </div>

      <div role="tabpanel" aria-label={t("addModeFile")} hidden={mode !== "file"} className="grid gap-4">
        {gate.blocked ? (
          <SubscriptionNotice what="import" />
        ) : !file ? (
          <FileDrop state={dropState} onFile={onPickFile} />
        ) : (
          <ImportFileCard file={file} importDetail={importDetail} onRemove={removeFile} />
        )}

        {ready && importDetail && importDetail.pairs.length > 0 ? (
          <div className="grid gap-2 max-h-[280px] overflow-y-auto border-t border-line pt-3">
            <p className="m-0 font-sans font-semibold text-[13px] leading-[18px] text-ink-muted">
              {t("newCardsPreview")}
            </p>
            <ImportPreviewList pairs={importDetail.pairs} limit={10} />
          </div>
        ) : null}
      </div>
    </Dialog>
  );
}
