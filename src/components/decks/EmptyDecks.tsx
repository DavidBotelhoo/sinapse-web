"use client";

import Link from "next/link";
import { Plus, Search, Star, Users } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import type { Scope } from "@/lib/api/decks";
import { useTranslations } from "next-intl";

export type EmptyDecksProps = {
  scope: Scope;
  hasFilters: boolean;
  onClearFilters: () => void;
};

export function EmptyDecks({ scope, hasFilters, onClearFilters }: EmptyDecksProps) {
  const t = useTranslations("decks");
  const tUi = useTranslations("ui");
  if (hasFilters) {
    return (
      <EmptyState
        icon={<Search strokeWidth={1.75} />}
        title={t("emptyFiltersTitle")}
        body={t("emptyFiltersBody")}
        primaryAction={
          <Button variant="primary" onClick={onClearFilters}>
            {tUi("clearFilters")}
          </Button>
        }
      />
    );
  }

  if (scope === "favorites") {
    return (
      <EmptyState
        icon={<Star strokeWidth={1.75} fill="currentColor" />}
        title={t("emptyFavoritesTitle")}
        body={t("emptyFavoritesBody")}
        primaryAction={
          <Link
            href="/flashcards?scope=all"
            className="inline-flex items-center justify-center gap-2 h-control px-5 rounded-md bg-primary text-on-primary font-sans font-semibold text-[15px] no-underline hover:bg-primary-hover"
          >
            {t("seeAll")}
          </Link>
        }
      />
    );
  }

  if (scope === "mine") {
    return (
      <EmptyState
        icon={<Plus strokeWidth={1.75} />}
        title={t("emptyMineTitle")}
        body={t("emptyMineBody")}
        primaryAction={
          <Link
            href="/flashcards/novo"
            className="inline-flex items-center justify-center gap-2 h-control px-5 rounded-md bg-primary text-on-primary font-sans font-semibold text-[15px] no-underline hover:bg-primary-hover"
          >
            {t("createDeck")}
          </Link>
        }
      />
    );
  }

  if (scope === "community") {
    return (
      <EmptyState
        icon={<Users strokeWidth={1.75} />}
        title={t("emptyCommunityTitle")}
        body={t("emptyCommunityBody")}
        primaryAction={
          <Link
            href="/comunidade"
            className="inline-flex items-center justify-center gap-2 h-control px-5 rounded-md bg-primary text-on-primary font-sans font-semibold text-[15px] no-underline hover:bg-primary-hover"
          >
            {t("goToCommunity")}
          </Link>
        }
      />
    );
  }

  // scope === "all"
  return (
    <EmptyState
      icon={<Plus strokeWidth={1.75} />}
      title={t("emptyAllTitle")}
      body={t("emptyAllBody")}
      primaryAction={
        <Link
          href="/flashcards/novo"
          className="inline-flex items-center justify-center gap-2 h-control px-5 rounded-md bg-primary text-on-primary font-sans font-semibold text-[15px] no-underline hover:bg-primary-hover"
        >
          {t("createDeck")}
        </Link>
      }
      secondaryAction={
        <Link
          href="/comunidade"
          className="inline-flex items-center justify-center gap-2 h-control px-5 rounded-md border border-line-strong bg-surface text-ink font-sans font-semibold text-[15px] no-underline hover:bg-surface-2"
        >
          {t("exploreCommunity")}
        </Link>
      }
    />
  );
}
