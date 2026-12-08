"use client";

import { useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { FileDrop, type FileDropState } from "@/components/ui/FileDrop";
import { ImportFileCard } from "./ImportFileCard";
import { ImportPreviewList } from "./ImportPreviewList";
import { useCreateImport, useImportQuery } from "@/lib/api/imports";
import { useAppendImport } from "@/lib/api/decks";
import { isApiError } from "@/lib/api/base";
import { SubscriptionNotice } from "@/components/billing/SubscriptionNotice";
import { useAccessGate } from "@/components/billing/useAccessGate";
import { useTranslations } from "next-intl";

export type ImportMoreDialogProps = {
  open: boolean;
  deckId: string;
  onClose: () => void;
};

export function ImportMoreDialog(props: ImportMoreDialogProps) {
  if (!props.open) return null;
  return <ImportMoreDialogBody {...props} />;
}

function ImportMoreDialogBody({ deckId, onClose }: ImportMoreDialogProps) {
  const t = useTranslations("decks");
  const tCommon = useTranslations("common");
  const [file, setFile] = useState<File | null>(null);
  const [importId, setImportId] = useState<string | null>(null);
  const [topError, setTopError] = useState<string | null>(null);

  const createImport = useCreateImport();
  const importQuery = useImportQuery(importId);
  const appendImport = useAppendImport();
  // Sem assinatura ativa: o aviso fica no lugar da área de importar.
  const gate = useAccessGate();

  async function onPickFile(f: File) {
    setFile(f);
    setTopError(null);
    try {
      const created = await createImport.mutateAsync(f);
      setImportId(created.id);
    } catch (err) {
      setFile(null);
      if (gate.handle(err)) return;
      setTopError(isApiError(err) ? err.message : t("uploadError"));
    }
  }

  function removeFile() {
    setFile(null);
    setImportId(null);
    setTopError(null);
  }

  async function confirmImport() {
    if (!importId) return;
    setTopError(null);
    try {
      await appendImport.mutateAsync({ deckId, importId });
      onClose();
    } catch (err) {
      if (gate.handle(err)) return removeFile();
      setTopError(isApiError(err) ? err.message : t("importError"));
    }
  }

  const importDetail = importQuery.data;
  const ready = importDetail?.status === "READY";
  const dropState: FileDropState = file ? { kind: "readOk", file, summary: "" } : { kind: "idle" };

  return (
    <Dialog
      open
      onClose={onClose}
      title={t("importMore")}
      description={t("importMoreBody")}
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={appendImport.isPending}>
            {tCommon("cancel")}
          </Button>
          <Button
            variant="primary"
            onClick={confirmImport}
            disabled={!ready || gate.blocked || appendImport.isPending}
            loading={appendImport.isPending}
            loadingText={t("importing")}
          >
            {t("importCards", {
              count: importDetail?.pairsFound ? importDetail.pairsFound - (importDetail.pairsMissingAnswer ?? 0) : 0,
            })}
          </Button>
        </>
      }
    >
      {topError ? (
        <p
          role="alert"
          className="m-0 px-3 py-2 rounded-md bg-danger-soft text-danger font-sans font-medium text-[13px] leading-[18px]"
        >
          {topError}
        </p>
      ) : null}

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
    </Dialog>
  );
}
