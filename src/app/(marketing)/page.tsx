import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  CalendarDays,
  Check,
  CheckCheck,
  CloudUpload,
  Flame,
  Layers,
  Minus,
  Play,
  Target,
  X,
} from "lucide-react";
import { Tag } from "@/components/ui/Tag";
import { Avatar } from "@/components/ui/Avatar";
import { PlanCard, PlansGrid } from "@/components/ui/PlanCard";
import { ProgressBar, StatCard, WeekStrip } from "@/components/ui/StatCard";
import { Wordmark } from "@/components/app/Wordmark";
import { AuthFlair } from "@/components/marketing/AuthFlair";
import { cn } from "@/lib/cn";
import { getPublicPlans } from "@/lib/api/billingServer";
import type { Plans as PlansData } from "@/lib/api/billing";
import { useTranslations } from "next-intl";
import { useFormat } from "@/i18n/format";

export default async function LandingPage() {
  const plans = await getPublicPlans();
  return (
    <>
      <TopBar />
      <main>
        <Hero />
        <HowItWorks />
        <ForWhom />
        <Plans plans={plans} />
        <CTA />
      </main>
      <Footer />
    </>
  );
}

function TopBar() {
  const t = useTranslations("landing");
  return (
    <header className="border-b border-line bg-bg">
      <div className="mx-auto max-w-[1200px] flex flex-wrap items-center gap-4 md:gap-6 px-5 md:px-8 py-[14px] md:py-[18px]">
        <Wordmark href="#topo" size="md" />
        <nav
          aria-label={t("sections")}
          className="hidden md:flex flex-wrap gap-7 ml-6 font-sans font-semibold text-[15px]"
        >
          <a href="#como-funciona" className="text-ink-muted hover:text-ink no-underline">
            {t("howItWorks")}
          </a>
          <a href="#para-quem" className="text-ink-muted hover:text-ink no-underline">
            {t("forWhom")}
          </a>
          <a href="#planos" className="text-ink-muted hover:text-ink no-underline">
            {t("plans")}
          </a>
        </nav>
        <div className="ml-auto flex gap-2 md:gap-3">
          <Link
            href="/entrar"
            className="inline-flex items-center justify-center gap-2 h-control-sm md:h-control px-4 md:px-5 rounded-sm md:rounded-md border border-line-strong bg-surface text-ink font-sans font-semibold text-[14px] md:text-[15px] no-underline hover:bg-surface-2"
          >
            {t("signIn")}
          </Link>
          <Link
            href="/criar-conta"
            className="inline-flex items-center justify-center gap-2 h-control-sm md:h-control px-4 md:px-5 rounded-sm md:rounded-md bg-primary text-on-primary font-sans font-semibold text-[14px] md:text-[15px] no-underline hover:bg-primary-hover"
          >
            {t("signUp")}
          </Link>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  const t = useTranslations("landing");
  return (
    <section
      id="topo"
      className="mx-auto max-w-[1200px] px-5 md:px-8 pt-10 md:pt-[88px] pb-12 md:pb-24 flex flex-col md:flex-row flex-wrap items-center gap-10 md:gap-16"
    >
      <div className="min-w-0 md:flex-[1_1_460px] flex flex-col items-start gap-5 md:gap-6">
        <Tag tone="brand">{t("heroTag")}</Tag>
        <h1 className="m-0 font-display font-bold tracking-[-0.015em] md:tracking-[-0.02em] text-display-lg md:text-display-xl text-balance text-ink">
          {t("heroTitle")}
        </h1>
        <p className="m-0 max-w-[34em] font-sans text-body-lg text-ink-muted">
          {t("heroBody")}
        </p>
        <div className="flex flex-col md:flex-row flex-wrap gap-2 md:gap-3 mt-1 md:mt-2 w-full md:w-auto">
          <Link
            href="/criar-conta"
            className="inline-flex items-center justify-center gap-2 h-[52px] px-6 rounded-md bg-primary text-on-primary font-sans font-semibold text-[16px] no-underline hover:bg-primary-hover"
          >
            {t("signUp")}
          </Link>
          <a
            href="#como-funciona"
            className="inline-flex items-center justify-center gap-2 h-[52px] md:h-[52px] px-6 rounded-md bg-transparent text-ink font-sans font-semibold text-[16px] no-underline hover:bg-surface-2 [&_svg]:size-[18px]"
          >
            {t("seeHow")}
            <ArrowRight aria-hidden strokeWidth={1.75} />
          </a>
        </div>
        <p className="m-0 w-full md:w-auto text-center md:text-left font-sans font-medium text-[13px] leading-[18px] text-ink-muted">
          {t("heroNote")}
        </p>
      </div>
      <HeroArt />
    </section>
  );
}

function HeroArt() {
  const t = useTranslations("landing");
  const tUi = useTranslations("ui");
  const letters = [...t("weekLetters")];
  return (
    <div
      aria-hidden
      className="min-w-0 md:flex-[1_1_520px] relative w-full md:h-[500px] flex flex-col md:block gap-4"
    >
      {/* Mobile accent streak chip */}
      <span className="md:hidden self-end mb-2 inline-flex items-center gap-[6px] h-8 px-3 rounded-sm bg-accent-soft text-on-accent-soft font-sans font-semibold text-[13px] shadow-md [&_svg]:size-4">
        <Flame aria-hidden strokeWidth={1.75} />
        {t("streakChip")}
      </span>
      <div
        className={cn(
          "md:absolute md:left-6 md:top-[72px] md:w-[440px]",
          "flex flex-col gap-4 min-h-[230px] md:min-h-[280px] p-6 md:p-8",
          "rounded-xl border border-line bg-surface",
          "shadow-[0_-10px_0_-5px_var(--color-surface-2),0_-20px_0_-10px_var(--color-line),var(--sn-shadow-lg)]",
          "md:-rotate-[2.5deg]",
        )}
      >
        <div className="flex items-center justify-between gap-2 font-sans font-semibold text-[13px] leading-[18px] text-ink-muted">
          <span>{t("artMeta")}</span>
          <Tag>{tUi("question")}</Tag>
        </div>
        <p className="m-0 flex-1 flex items-center font-display font-semibold text-[22px] leading-[30px] md:text-card-question text-ink text-pretty">
          {t("artQuestion")}
        </p>
        <p className="hidden md:block m-0 text-center font-sans font-medium text-[12px] leading-4 text-ink-muted">
          {tUi("thinkTap")}
        </p>
      </div>
      <div
        aria-hidden
        className={cn(
          "md:absolute md:left-12 md:top-[404px] md:w-[420px]",
          "grid grid-cols-4 gap-2",
        )}
      >
        {(
          [
            { label: "again", Icon: X, tone: "bg-again-soft text-on-again-soft" },
            { label: "hard", Icon: Minus, tone: "bg-hard-soft text-on-hard-soft" },
            { label: "good", Icon: Check, tone: "bg-good-soft text-on-good-soft" },
            { label: "easy", Icon: CheckCheck, tone: "bg-easy-soft text-on-easy-soft" },
          ] as const
        ).map(({ label, Icon, tone }) => (
          <span
            key={label}
            className={cn(
              "flex flex-col items-center justify-center gap-[2px] min-h-[60px] md:min-h-14 px-1",
              "rounded-lg border-[1.5px] border-transparent font-sans font-bold text-[15px] leading-5 [&_svg]:size-5",
              tone,
            )}
          >
            <Icon aria-hidden strokeWidth={1.75} />
            {tUi(label)}
          </span>
        ))}
      </div>
      <div className="hidden md:block absolute right-0 top-0 w-[232px] shadow-md">
        <StatCard
          tone="accent"
          icon={<Flame />}
          label={tUi("streak")}
          value={12}
          unit={t("days")}
          footer={
            <WeekStrip
              days={letters.map((letter, i) => ({ letter, done: true, today: i === letters.length - 1 }))}
            />
          }
        />
      </div>
      <div className="hidden md:block absolute right-6 top-[300px] w-[200px] shadow-md">
        <StatCard
          icon={<Target />}
          label={t("accuracy")}
          value="78%"
          footer={<ProgressBar value={78} label={t("accuracy")} />}
        />
      </div>
    </div>
  );
}

function HowItWorks() {
  const t = useTranslations("landing");
  const steps = [
    { icon: CloudUpload, title: t("step1Title"), body: t("step1Body") },
    { icon: Play, title: t("step2Title"), body: t("step2Body") },
    { icon: CalendarDays, title: t("step3Title"), body: t("step3Body") },
  ];
  return (
    <section
      id="como-funciona"
      className="bg-surface border-y border-line"
    >
      <div className="mx-auto max-w-[1200px] px-5 md:px-8 py-12 md:py-24 flex flex-col gap-8 md:gap-12">
        <div className="flex flex-col gap-2 md:gap-3 max-w-[640px]">
          <span className="font-sans font-semibold text-[13px] leading-[18px] text-primary">
            {t("howItWorks")}
          </span>
          <h2 className="m-0 font-display font-bold text-[28px] md:text-display-lg leading-[34px] md:leading-[44px] tracking-[-0.01em] md:tracking-[-0.015em] text-ink">
            {t("stepsTitle")}
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-6">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.title}
                className="flex md:flex-col gap-4 md:gap-[14px] p-5 md:p-7 rounded-lg bg-bg border border-line"
              >
                <span
                  aria-hidden
                  className="grid place-items-center w-11 h-11 md:w-[52px] md:h-[52px] shrink-0 rounded-full bg-primary-soft text-on-primary-soft [&_svg]:size-5 md:[&_svg]:size-6"
                >
                  <Icon strokeWidth={1.75} />
                </span>
                <div className="flex flex-col gap-1 md:gap-2">
                  <h3 className="m-0 font-display font-semibold text-title-3 md:text-title-2 text-ink">
                    {step.title}
                  </h3>
                  <p className="m-0 font-sans text-body text-ink-muted">{step.body}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function ForWhom() {
  const t = useTranslations("landing");
  const f = useFormat();
  const lines = [t("line1"), t("line2"), t("line3"), t("line4")];
  return (
    <section
      id="para-quem"
      className="mx-auto max-w-[1200px] px-5 md:px-8 py-12 md:py-24 flex flex-col md:flex-row flex-wrap items-center gap-10 md:gap-16"
    >
      <div className="min-w-0 md:flex-[1_1_400px] flex flex-col gap-4 md:gap-5">
        <span className="font-sans font-semibold text-[13px] leading-[18px] text-primary">
          {t("forWhom")}
        </span>
        <h2 className="m-0 font-display font-bold text-[28px] md:text-display-lg leading-[34px] md:leading-[44px] tracking-[-0.01em] md:tracking-[-0.015em] text-balance text-ink">
          {t("forWhomTitle")}
        </h2>
        <ul className="mt-2 m-0 p-0 list-none flex flex-col gap-3 md:gap-4 font-sans text-body-lg">
          {lines.map((line) => (
            <li key={line} className="flex gap-3">
              <Check
                aria-hidden
                strokeWidth={1.75}
                className="size-5 mt-[3px] text-primary shrink-0"
              />
              <span>{line}</span>
            </li>
          ))}
        </ul>
      </div>
      <div
        aria-hidden
        className="min-w-0 md:flex-[1_1_520px] w-full grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-6"
      >
        <DecorativeDeck title={t("deck1")} year={f.year(2)} subject={t("subject1")} cards={84} mastery={62} />
        <DecorativeDeck title={t("deck2")} year={f.year(1)} subject={t("subject2")} cards={48} community="Marina" />
        <DecorativeDeck title={t("deck3")} year={f.year(3)} subject={t("subject3")} cards={12} todayLabel />
        <DecorativeDeck title={t("deck4")} year={f.year(2)} subject={t("subject4")} cards={58} mastery={35} />
      </div>
    </section>
  );
}

function DecorativeDeck({
  title,
  year,
  subject,
  cards,
  mastery,
  community,
  todayLabel,
}: {
  title: string;
  year: string;
  subject: string;
  cards: number;
  mastery?: number;
  community?: string;
  todayLabel?: boolean;
}) {
  const t = useTranslations("landing");
  const tDecks = useTranslations("decks");
  const f = useFormat();
  return (
    <div
      className={cn(
        "relative grid content-start gap-3 mt-4 p-5 rounded-lg border border-line bg-surface",
        "shadow-[0_-8px_0_-4px_var(--color-surface-2),0_-16px_0_-8px_var(--color-line)]",
      )}
    >
      <div className="flex flex-wrap gap-[6px]">
        <Tag>{year}</Tag>
        <Tag tone="brand">{subject}</Tag>
      </div>
      <h3 className="m-0 font-display font-semibold text-title-3 text-ink text-balance">
        {title}
      </h3>
      <div className="flex flex-wrap gap-x-3 gap-y-1 font-sans font-medium text-[13px] leading-[18px] text-ink-muted [&_svg]:size-[15px]">
        <span className="inline-flex items-center gap-1">
          <Layers aria-hidden strokeWidth={1.75} />
          {todayLabel ? t("dueToday", { count: cards }) : f.cards(cards)}
        </span>
      </div>
      {typeof mastery === "number" ? <ProgressBar value={mastery} /> : null}
      {community ? (
        <div className="flex items-center justify-between gap-3 mt-1">
          <span className="flex items-center gap-2 font-sans font-medium text-[13px] text-ink-muted">
            <Avatar name={community} size="xs" decorative />
            {tDecks.rich("by", { name: community, b: (chunks) => <b className="text-ink font-semibold">{chunks}</b> })}
          </span>
          <span className="inline-flex items-center gap-2 h-control-sm px-4 rounded-sm bg-surface text-ink border border-line-strong font-sans font-semibold text-[14px] [&_svg]:size-[18px]">
            <Bookmark aria-hidden strokeWidth={1.75} /> {t("save")}
          </span>
        </div>
      ) : null}
    </div>
  );
}

function Plans({ plans }: { plans: PlansData | null }) {
  const t = useTranslations("landing");
  const tBilling = useTranslations("billing");
  const f = useFormat();
  const price = (interval: "MONTH" | "YEAR") => {
    const p = plans?.plans.find((x) => x.interval === interval);
    return p ? f.money(p.priceCents) : undefined;
  };
  return (
    <section
      id="planos"
      className="bg-surface border-y border-line"
    >
      <div className="mx-auto max-w-[1200px] px-5 md:px-8 py-12 md:py-24 flex flex-col md:items-center gap-6 md:gap-12">
        <div className="flex flex-col md:items-center gap-2 md:gap-3 md:text-center">
          <span className="font-sans font-semibold text-[13px] leading-[18px] text-primary">
            {t("plans")}
          </span>
          <h2 className="m-0 font-display font-bold text-[28px] md:text-display-lg leading-[34px] md:leading-[44px] tracking-[-0.01em] md:tracking-[-0.015em] text-ink">
            {t("plansTitle")}
          </h2>
          <p className="m-0 font-sans text-body md:text-body-lg text-ink-muted">
            {t("plansBody")}
          </p>
        </div>
        <PlansGrid className="w-full max-w-[760px]">
          <PlanCard
            name={tBilling("nameMONTHLY")}
            priceLabel={price("MONTH")}
            periodLabel={tBilling("perMonth")}
            status="available"
            highlights={[
              t("monthlyHighlight1"),
              t("monthlyHighlight2"),
              t("monthlyHighlight3"),
              t("monthlyHighlight4"),
            ]}
            action={
              <Link
                href="/criar-conta"
                className="inline-flex items-center justify-center gap-2 h-control px-5 rounded-md border border-line-strong bg-surface text-ink font-sans font-semibold text-[15px] no-underline hover:bg-surface-2 w-full"
              >
                {t("subscribeMonthly")}
              </Link>
            }
          />
          <PlanCard
            name={tBilling("nameYEARLY")}
            priceLabel={price("YEAR")}
            periodLabel={tBilling("perYear")}
            status="available"
            featured
            className="order-first md:order-none"
            badge={<Tag tone="brand">{t("yearlyBadge")}</Tag>}
            highlights={[t("yearlyHighlight1"), t("yearlyHighlight2")]}
            action={
              <Link
                href="/criar-conta"
                className="inline-flex items-center justify-center gap-2 h-control px-5 rounded-md bg-primary text-on-primary font-sans font-semibold text-[15px] no-underline hover:bg-primary-hover w-full"
              >
                {t("subscribeYearly")}
              </Link>
            }
          />
        </PlansGrid>
      </div>
    </section>
  );
}

function CTA() {
  const t = useTranslations("landing");
  return (
    <section className="mx-auto max-w-[1200px] px-5 md:px-8 py-12 md:py-24">
      <div className="relative overflow-hidden rounded-xl bg-primary text-on-primary p-8 md:p-16 flex flex-col md:flex-row flex-wrap items-start md:items-center md:justify-between gap-6 md:gap-8">
        <AuthFlair />
        <div className="relative flex flex-col gap-2 md:gap-3 max-w-[560px]">
          <h2 className="m-0 font-display font-bold text-[28px] md:text-display-lg leading-[34px] md:leading-[44px] tracking-[-0.01em] md:tracking-[-0.015em] text-balance">
            {t("ctaTitle")}
          </h2>
          <p className="m-0 font-sans text-body-lg">
            {t("ctaBody")}
          </p>
        </div>
        <Link
          href="/criar-conta"
          className="relative inline-flex items-center justify-center gap-2 h-[52px] px-6 rounded-md bg-surface text-ink border border-surface font-sans font-semibold text-[16px] no-underline hover:bg-surface-2"
        >
          {t("signUp")}
        </Link>
      </div>
    </section>
  );
}

function Footer() {
  const t = useTranslations("landing");
  return (
    <footer className="border-t border-line">
      <div className="mx-auto max-w-[1200px] px-5 md:px-8 py-8 flex flex-wrap items-center gap-4 md:gap-6 font-sans text-[14px] leading-5 text-ink-muted">
        <Wordmark size="sm" />
        <span>{t("tagline")}</span>
        <nav aria-label={t("footer")} className="flex flex-wrap gap-5 md:ml-auto">
          <a href="#termos" className="text-ink-muted hover:text-ink no-underline">
            {t("terms")}
          </a>
          <a href="#privacidade" className="text-ink-muted hover:text-ink no-underline">
            {t("privacy")}
          </a>
          <a href="#contato" className="text-ink-muted hover:text-ink no-underline">
            {t("contact")}
          </a>
        </nav>
        <span>© 2026 Sinapse</span>
      </div>
    </footer>
  );
}
