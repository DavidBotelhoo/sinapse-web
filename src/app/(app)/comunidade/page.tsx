"use client";

import { useEffect, useRef, useState } from "react";
import { Clock, Flame, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { ConfirmDialog } from "@/components/ui/Dialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { SegmentedTabs } from "@/components/ui/SegmentedTabs";
import { CommunityDeckCard } from "@/components/community/CommunityDeckCard";
import { DeckFilters } from "@/components/decks/DeckFilters";
import { useDeckFiltersUrl } from "@/components/decks/useDeckFiltersUrl";
import {
  useCommunityDecks,
  useToggleCommunitySave,
  type CommunityDeck,
  type CommunitySort,
} from "@/lib/api/community";
import { isApiError } from "@/lib/api/base";
import { useTranslations } from "next-intl";

export default function ComunidadePage() {
  const t = useTranslations("community");
  const tDecks = useTranslations("decks");
  const tUi = useTranslations("ui");
  const filtersState = useDeckFiltersUrl();
  const { params, changeUrl, q, years, subjectIds, clearFilters, hasFilters, setQInput } = filtersState;
  const sort: CommunitySort = params.get("sort") === "recent" ? "recent" : "popular";

  const decks = useCommunityDecks({ sort, year: years, subjectIds, q });
  const toggle = useToggleCommunitySave();
  const [unsaving, setUnsaving] = useState<CommunityDeck | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  function onSortChange(next: CommunitySort) {
    changeUrl((sp) => {
      if (next === "popular") sp.delete("sort");
      else sp.set("sort", next);
    }, "push");
  }

  function setSaved(deck: CommunityDeck, saved: boolean) {
    setSaveError(null);
    toggle.mutate(
      { id: deck.id, saved },
      {
        onError: (err) =>
          setSaveError(
            isApiError(err) && err.status === 404
              ? t("unavailableNamed", { name: deck.name })
              : saved
                ? t("saveError")
                : t("removeError"),
          ),
      },
    );
  }

  // Salvar é na hora; tirar apaga o progresso, então pede confirmação antes.
  function onToggleSave(deck: CommunityDeck) {
    if (deck.isSaved) setUnsaving(deck);
    else setSaved(deck, true);
  }

  const sentinelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !decks.hasNextPage) return;
    const obs = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting && !decks.isFetchingNextPage) decks.fetchNextPage();
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, [decks.hasNextPage, decks.isFetchingNextPage, decks]);

  const items = decks.data?.pages.flatMap((p) => p.items) ?? [];
  const total = decks.data?.pages[0]?.total ?? 0;
  const summary = hasFilters ? t("found", { count: total }) : t("summary", { count: total, sort });

  const sortTabs = (variant: "line" | "block") => (
    <SegmentedTabs<CommunitySort>
      ariaLabel={t("sortLabel")}
      variant={variant}
      value={sort}
      onChange={onSortChange}
      items={[
        { value: "popular", label: t("popular"), icon: <Flame aria-hidden strokeWidth={1.75} /> },
        { value: "recent", label: t("recent"), icon: <Clock aria-hidden strokeWidth={1.75} /> },
      ]}
    />
  );

  return (
    <div className="flex flex-col gap-7 md:gap-8">
      <header className="flex flex-col gap-1">
        <h1 className="m-0 font-display text-title-1 text-ink">{t("title")}</h1>
        <p className="m-0 text-ink-muted">
          {t("subtitle")}
          <span className="max-md:hidden"> {t("subtitleMore")}</span>
        </p>
      </header>

      <div className="flex flex-col gap-4 md:gap-5">
        <DeckFilters
          state={filtersState}
          searchPlaceholder={t("searchPlaceholder")}
          mobileSlot={sortTabs("block")}
          trailing={sortTabs("line")}
        />
        {decks.data ? (
          <p className="m-0 font-sans font-medium text-[13px] leading-[18px] text-ink-muted tabular-nums max-md:sr-only" aria-live="polite">
            {summary}
          </p>
        ) : null}
      </div>

      {saveError ? (
        <p role="alert" className="m-0 px-3 py-2 rounded-md bg-danger-soft text-danger font-sans font-medium text-[13px] leading-[18px]">
          {saveError}
        </p>
      ) : null}

      {decks.isLoading ? (
        <p className="m-0 text-center font-sans text-ink-muted py-10">{tDecks("loading")}</p>
      ) : decks.isError ? (
        <p role="alert" className="m-0 text-center font-sans text-ink-muted py-10">
          {t("loadError")}{" "}
          <Button variant="ghost" size="sm" onClick={() => decks.refetch()}>
            {t("tryAgain")}
          </Button>
        </p>
      ) : items.length === 0 ? (
        hasFilters ? (
          <EmptyState
            icon={<Search strokeWidth={1.75} />}
            title={tDecks("emptyFiltersTitle")}
            body={t("emptyFiltersBody")}
            primaryAction={
              <Button
                variant="primary"
                onClick={() => {
                  setQInput("");
                  clearFilters();
                }}
              >
                {tUi("clearFilters")}
              </Button>
            }
          />
        ) : (
          <EmptyState
            title={t("emptyTitle")}
            body={t("emptyBody")}
            primaryAction={
              <ButtonLink href="/flashcards/novo" iconLeft={<Plus aria-hidden strokeWidth={1.75} />}>
                {tDecks("createDeck")}
              </ButtonLink>
            }
          />
        )
      ) : (
        <>
          <section
            aria-label={t("gridLabel")}
            className="-mt-4 md:-mt-3 grid gap-x-4 gap-y-4 md:gap-y-6 [grid-template-columns:repeat(auto-fill,minmax(240px,1fr))]"
          >
            {items.map((deck) => (
              <CommunityDeckCard key={deck.id} deck={deck} onToggleSave={onToggleSave} />
            ))}
          </section>
          <div ref={sentinelRef} aria-hidden className="h-1" />
          {decks.hasNextPage ? (
            <div className="flex justify-center">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => decks.fetchNextPage()}
                loading={decks.isFetchingNextPage}
                loadingText={tDecks("loadingMore")}
              >
                {tDecks("loadMore")}
              </Button>
            </div>
          ) : null}
        </>
      )}

      <ConfirmDialog
        open={unsaving !== null}
        onClose={() => setUnsaving(null)}
        onConfirm={() => {
          if (unsaving) setSaved(unsaving, false);
          setUnsaving(null);
        }}
        title={tDecks("removeSavedTitle")}
        description={tDecks("removeSavedBody")}
        confirmLabel={tDecks("remove")}
        variant="danger"
      />
    </div>
  );
}
