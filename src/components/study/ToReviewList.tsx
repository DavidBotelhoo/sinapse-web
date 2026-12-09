import Image from "next/image";
import { Tag } from "@/components/ui/Tag";
import type { CardImageData } from "@/components/ui/CardImage";
import { cn } from "@/lib/cn";
import { useTranslations } from "next-intl";
import type { Messages } from "@/i18n/messages";

export type ToReviewItem = {
  id: string;
  question: string;
  /** Imagem da pergunta, em miniatura (a pergunta pode ser só a imagem). */
  image?: CardImageData | null;
  meta: string;
  due: string;
};

/** "voltam em 10 min": quando o primeiro card errado volta. */
type StudyT = (key: keyof Messages["study"], values?: Record<string, string | number>) => string;

export function returnsLabel(dues: ReadonlyArray<string>, t: StudyT, now = Date.now()) {
  const first = Math.min(...dues.map((d) => new Date(d).getTime()));
  const count = dues.length;
  const min = Math.max(1, Math.round((first - now) / 60_000));
  if (min < 60) return t("returnsMin", { count, n: min });
  const hours = Math.round(min / 60);
  if (hours < 24) return t("returnsHours", { count, n: hours });
  const days = Math.round(hours / 24);
  return days === 1 ? t("returnsTomorrow", { count }) : t("returnsDays", { count, n: days });
}

/** "Para rever": os cards com Errei, no resumo da sessão (ss-card + ss-list). */
export function ToReviewList({ items, className }: { items: ReadonlyArray<ToReviewItem>; className?: string }) {
  const t = useTranslations("study");
  const tUi = useTranslations("ui");
  if (items.length === 0) return null;
  return (
    <section
      aria-labelledby="ss-errou"
      className={cn("flex flex-col gap-4 p-5 md:p-6 rounded-xl border border-line bg-surface", className)}
    >
      <div className="flex items-center justify-between gap-3">
        <h3 id="ss-errou" className="m-0 font-display font-semibold text-[18px] leading-6 text-ink">
          {t("toReview")}
        </h3>
        <Tag tone="accent">{returnsLabel(items.map((i) => i.due), t)}</Tag>
      </div>
      <ul className="flex flex-col m-0 p-0 list-none">
        {items.map((it, i) => (
          <li key={it.id} className={cn("flex gap-3 py-3", i === 0 ? "pt-0" : "border-t border-line")}>
            <span aria-hidden className="mt-[7px] size-[10px] shrink-0 rounded-[3px] bg-again" />
            {it.image ? (
              <Image
                src={it.image.thumbUrl}
                alt=""
                width={80}
                height={80}
                unoptimized
                className="size-10 shrink-0 rounded-sm border border-line object-cover bg-surface-2"
              />
            ) : null}
            <p className="m-0 min-w-0 text-ink">
              {it.question.trim() ? it.question : tUi("questionImage")}
              <small className="block font-sans font-medium text-[12px] leading-4 text-ink-muted">{it.meta}</small>
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
