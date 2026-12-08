"use client";

import { useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { DeckForm, type DeckFormValues } from "./DeckForm";
import { useCourseQuery } from "@/lib/api/courses";
import type { DeckDetail } from "@/lib/api/decks";
import { isApiError } from "@/lib/api/base";
import { useTranslations } from "next-intl";

export type DeckEditDialogProps = {
  open: boolean;
  deck: DeckDetail;
  onClose: () => void;
  onSave: (values: { name: string; year: number; subjectIds: ReadonlyArray<string> }) => Promise<void>;
};

export function DeckEditDialog(props: DeckEditDialogProps) {
  if (!props.open) return null;
  return <DeckEditDialogBody {...props} />;
}

function DeckEditDialogBody({ deck, onClose, onSave }: DeckEditDialogProps) {
  const t = useTranslations("decks");
  const tCommon = useTranslations("common");
  const course = useCourseQuery();
  const [values, setValues] = useState<DeckFormValues>({
    name: deck.name,
    year: deck.year,
    subjectIds: deck.subjects.map((s) => s.id),
    visibility: deck.visibility,
  });
  const [saving, setSaving] = useState(false);
  const [topError, setTopError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | undefined>(undefined);

  const years = course.data ? Array.from({ length: course.data.years }, (_, i) => i + 1) : [];
  const subjects = course.data?.subjects ?? [];

  async function submit() {
    setTopError(null);
    setNameError(undefined);
    if (!values.name.trim()) {
      setNameError(t("missingName"));
      return;
    }
    if (values.year === null) {
      setTopError(t("missingYear"));
      return;
    }
    if (values.subjectIds.length === 0) {
      setTopError(t("missingSubjects"));
      return;
    }
    setSaving(true);
    try {
      await onSave({
        name: values.name.trim(),
        year: values.year,
        subjectIds: values.subjectIds,
      });
      onClose();
    } catch (err) {
      setTopError(isApiError(err) ? err.message : tCommon("saveError"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={t("editDeckTitle")}
      description={t("editDeckBody")}
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            {tCommon("cancel")}
          </Button>
          <Button variant="primary" onClick={submit} loading={saving} loadingText={tCommon("saving")}>
            {tCommon("save")}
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
      <DeckForm
        years={years}
        subjects={subjects}
        value={values}
        onChange={setValues}
        showVisibility={false}
        nameError={nameError}
      />
    </Dialog>
  );
}
