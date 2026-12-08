"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Globe, Lock, Search } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { Chip, Chips } from "@/components/ui/Chip";
import { SegmentedTabs } from "@/components/ui/SegmentedTabs";
import type { Visibility } from "@/lib/api/decks";
import type { Subject } from "@/lib/api/courses";
import { useTranslations } from "next-intl";
import { useFormat } from "@/i18n/format";

/** Quantas matérias aparecem antes de "Mostrar mais". */
const SUBJECTS_COLLAPSED = 10;

export type DeckFormValues = {
  name: string;
  year: number | null;
  subjectIds: ReadonlyArray<string>;
  visibility: Visibility;
};

export type DeckFormProps = {
  years: ReadonlyArray<number>;
  subjects: ReadonlyArray<Subject>;
  value: DeckFormValues;
  onChange: (next: DeckFormValues) => void;
  showVisibility?: boolean;
  nameError?: string;
  /** Dica do nome. Na criação, muda quando o nome veio do arquivo (telas 13 e 14). */
  nameHint?: string;
};

export function DeckForm({
  years,
  subjects,
  value,
  onChange,
  showVisibility = true,
  nameError,
  nameHint,
}: DeckFormProps) {
  const t = useTranslations("decks");
  const f = useFormat();
  const [query, setQuery] = useState("");
  const [showAllSubjects, setShowAllSubjects] = useState(false);

  const selected = useMemo(() => new Set(value.subjectIds), [value.subjectIds]);
  const searching = query.trim().length > 0;
  const filtered = useMemo(() => {
    if (!searching) return subjects;
    const q = query.trim().toLowerCase();
    return subjects.filter((s) => s.name.toLowerCase().includes(q));
  }, [subjects, query, searching]);

  // Recolhido, mostra as primeiras matérias e também as já escolhidas que ficariam escondidas
  // (por exemplo, uma achada pela busca). Na busca, mostra todos os resultados.
  const collapsible = !searching && subjects.length > SUBJECTS_COLLAPSED;
  const visible = useMemo(() => {
    if (!collapsible || showAllSubjects) return filtered;
    return filtered.filter((s, i) => i < SUBJECTS_COLLAPSED || selected.has(s.id));
  }, [collapsible, showAllSubjects, filtered, selected]);
  const hiddenCount = filtered.length - visible.length;

  function patch(next: Partial<DeckFormValues>) {
    onChange({ ...value, ...next });
  }

  function toggleSubject(id: string) {
    const current = new Set(value.subjectIds);
    if (current.has(id)) current.delete(id);
    else current.add(id);
    patch({ subjectIds: [...current] });
  }

  return (
    <div className="grid gap-5">
      <TextField
        label={t("nameLabel")}
        placeholder={t("namePlaceholder")}
        value={value.name}
        onChange={(e) => patch({ name: e.target.value })}
        hint={nameHint ?? t("nameHint")}
        error={nameError}
        maxLength={120}
      />

      <div className="grid gap-2">
        <p className="m-0 font-sans font-semibold text-[13px] leading-[18px] text-ink">{t("courseYear")}</p>
        <Chips group="radio" label={t("courseYear")}>
          {years.map((y) => (
            <Chip
              key={y}
              role="radio"
              selected={value.year === y}
              onClick={() => patch({ year: y })}
            >
              {f.year(y)}
            </Chip>
          ))}
        </Chips>
      </div>

      <div className="grid gap-2">
        <p className="m-0 font-sans font-semibold text-[13px] leading-[18px] text-ink">
          {t("subjects")} <span className="font-medium text-ink-muted">{t("subjectsHint")}</span>
        </p>
        <label className="flex items-center gap-2 h-control-sm px-3 rounded-sm border border-line-strong bg-surface focus-within:border-primary focus-within:shadow-[0_0_0_3px_var(--color-primary-soft)]">
          <Search aria-hidden strokeWidth={1.75} className="size-4 text-ink-faint" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("searchOtherSubject")}
            aria-label={t("searchSubject")}
            className="flex-1 min-w-0 bg-transparent outline-0 border-0 font-sans text-[14px] leading-5 text-ink placeholder:text-ink-faint"
          />
        </label>
        <Chips group="checkbox" label={t("subjects")}>
          {filtered.length === 0 ? (
            <span className="font-sans text-[13px] text-ink-muted">{t("noSubjects")}</span>
          ) : (
            visible.map((s) => (
              <Chip key={s.id} selected={selected.has(s.id)} onClick={() => toggleSubject(s.id)}>
                {s.name}
              </Chip>
            ))
          )}
        </Chips>
        {collapsible && (hiddenCount > 0 || showAllSubjects) ? (
          <Button
            variant="ghost"
            size="sm"
            className="justify-self-start -ml-2 px-2"
            aria-expanded={showAllSubjects}
            onClick={() => setShowAllSubjects((v) => !v)}
            iconRight={showAllSubjects ? <ChevronUp strokeWidth={1.75} /> : <ChevronDown strokeWidth={1.75} />}
          >
            {showAllSubjects ? t("showLess") : t("showMore", { count: hiddenCount })}
          </Button>
        ) : null}
      </div>

      {showVisibility ? (
        <div className="grid gap-2">
          <p className="m-0 font-sans font-semibold text-[13px] leading-[18px] text-ink">{t("visibility")}</p>
          <SegmentedTabs
            as="radio"
            variant="block"
            ariaLabel={t("visibility")}
            value={value.visibility}
            onChange={(v) => patch({ visibility: v })}
            items={[
              {
                value: "PRIVATE",
                label: (
                  <span className="inline-flex items-center gap-2">
                    <Lock aria-hidden strokeWidth={1.75} /> {t("private")}
                  </span>
                ),
              },
              {
                value: "PUBLIC",
                label: (
                  <span className="inline-flex items-center gap-2">
                    <Globe aria-hidden strokeWidth={1.75} /> {t("public")}
                  </span>
                ),
              },
            ]}
          />
          <p className="m-0 font-sans font-medium text-[12px] leading-4 text-ink-muted">
            {value.visibility === "PRIVATE"
              ? t("privateHint")
              : t("publicHint")}
          </p>
        </div>
      ) : null}
    </div>
  );
}
