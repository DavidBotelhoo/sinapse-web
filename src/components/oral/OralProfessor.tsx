"use client";

import { useEffect, useId, useRef } from "react";
import { cn } from "@/lib/cn";
import { useTranslations } from "next-intl";

/*
 * O professor do modo Oral, de pé entre a lousa e a ponta da mesa (onde fica o mate dele),
 * desenhado com volume (luz no alto à esquerda, sombra embaixo à direita). As cores saem dos tokens do tema; as de pele, cabelo e luz são misturas de tokens
 * (`--pf-*`, no contêiner) para o professor ficar igual nos dois temas, enquanto a sala segue o
 * tema. Com `audioLevel` (a voz da API), a boca abre conforme o volume da fala; com a voz do
 * navegador, que não dá o volume, ela mexe num ritmo fixo. Movimento reduzido: boca parada,
 * meio aberta.
 */

const ANIM = "[transform-box:fill-box] motion-reduce:animate-none";

const PALETTE = cn(
  // Luz e o tom mais escuro da cena (claro e escuro de verdade nos dois temas).
  "[--pf-hi:var(--color-surface)] dark:[--pf-hi:var(--color-ink)]",
  "[--pf-deep:var(--color-ink)] dark:[--pf-deep:var(--color-bg)]",
  // Sombra quente: o on-accent é marrom-escuro nos dois temas.
  "[--pf-warm:var(--color-on-accent)]",
  "[--pf-skin:color-mix(in_oklab,var(--color-accent)_18%,var(--color-warning-soft))]",
  "dark:[--pf-skin:color-mix(in_oklab,var(--color-on-accent-soft)_45%,var(--color-ink))]",
  "[--pf-hair:color-mix(in_oklab,var(--pf-deep)_72%,var(--pf-warm))]",
  "[--pf-coat:var(--color-primary)]",
  // O mate: cuia de porongo (marrom-avermelhado) e erva.
  "[--pf-gourd:color-mix(in_oklab,color-mix(in_oklab,var(--color-accent),var(--pf-warm)_58%),var(--pf-skin)_16%)]",
  "[--pf-yerba:color-mix(in_oklab,var(--color-success),var(--color-warning)_35%)]",
  "dark:[--pf-yerba:color-mix(in_oklab,color-mix(in_oklab,var(--color-success),var(--color-warning)_35%),var(--pf-deep)_45%)]",
);

const mix = (a: string, b: string, pct: number) =>
  `color-mix(in oklab, ${a}, ${b} ${pct}%)`;
const SKIN = "var(--pf-skin)";
const HI = "var(--pf-hi)";
const DEEP = "var(--pf-deep)";
const WARM = "var(--pf-warm)";
const COAT = "var(--pf-coat)";
const HAIR = "var(--pf-hair)";
const GOURD = "var(--pf-gourd)";
const YERBA = "var(--pf-yerba)";
const METAL = mix(HI, DEEP, 28);

// Os braços são traços grossos: a sombra por baixo, a manga por cima e um fio de luz.
function Sleeve({ d }: { d: string }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={mix(COAT, DEEP, 42)} strokeWidth="20" />
      <path d={d} stroke={COAT} strokeWidth="14" transform="translate(-1.5 -1.5)" />
      <path d={d} stroke={HI} strokeOpacity="0.16" strokeWidth="4" transform="translate(-4 -3)" />
    </g>
  );
}

function Stop({
  at,
  color,
  opacity,
}: {
  at: string;
  color: string;
  opacity?: number;
}) {
  return (
    <stop
      offset={at}
      style={{
        stopColor: color,
        ...(opacity !== undefined ? { stopOpacity: opacity } : {}),
      }}
    />
  );
}

export function OralProfessor({
  speaking,
  audioLevel,
  boardTitle,
  boardSubtitle,
  badge,
  className,
}: {
  speaking: boolean;
  /** Volume da voz agora (0 a 1), quando o áudio é da API: a boca acompanha. */
  audioLevel?: (() => number) | undefined;
  boardTitle: string;
  boardSubtitle?: string | null;
  /** "Pergunta 1 de 3", na parede embaixo da lousa. */
  badge?: string | null;
  className?: string;
}) {
  const t = useTranslations("oral");
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const id = (name: string) => `pf-${uid}-${name}`;
  const url = (name: string) => `url(#${id(name)})`;
  const mouth = useRef<SVGGElement>(null);
  const synced = speaking && Boolean(audioLevel);

  // A boca segue o volume: abre rápido no começo de cada sílaba e fecha mais devagar.
  useEffect(() => {
    const el = mouth.current;
    if (!el || !synced || !audioLevel) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.setProperty("--pf-open", "0.55");
      return;
    }
    let open = 0;
    let frame = 0;
    const tick = () => {
      const target = audioLevel();
      open += (target - open) * (target > open ? 0.6 : 0.25);
      el.style.setProperty("--pf-open", open.toFixed(3));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      el.style.setProperty("--pf-open", "0");
    };
  }, [synced, audioLevel]);

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border border-line bg-surface-2",
        PALETTE,
        className,
      )}
    >
      <svg
        viewBox="0 0 480 270"
        role="img"
        aria-label={t("professorAlt")}
        className="block w-full h-auto"
      >
        <defs>
          <filter id={id("blur")} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
          <filter
            id={id("blur-sm")}
            x="-30%"
            y="-30%"
            width="160%"
            height="160%"
          >
            <feGaussianBlur stdDeviation="2" />
          </filter>
          {/* Luz no fundo, atrás do professor */}
          <radialGradient id={id("spot")} cx="68%" cy="50%" r="55%">
            <Stop at="0%" color={HI} opacity={0.55} />
            <Stop at="100%" color={HI} opacity={0} />
          </radialGradient>
          {/* Lousa: moldura com bisel e o quadro com brilho no meio */}
          <linearGradient id={id("frame")} x1="0" y1="0" x2="0" y2="1">
            <Stop at="0%" color={mix("var(--color-line-strong)", HI, 30)} />
            <Stop at="100%" color={mix("var(--color-line-strong)", DEEP, 35)} />
          </linearGradient>
          <radialGradient id={id("board")} cx="45%" cy="35%" r="75%">
            <Stop at="0%" color={mix("var(--color-ink)", HI, 10)} />
            <Stop at="100%" color={mix("var(--color-ink)", DEEP, 25)} />
          </radialGradient>
          {/* Pele: luz no alto à esquerda */}
          <radialGradient id={id("face")} cx="38%" cy="32%" r="75%">
            <Stop at="0%" color={mix(SKIN, HI, 45)} />
            <Stop at="55%" color={SKIN} />
            <Stop at="100%" color={mix(SKIN, WARM, 28)} />
          </radialGradient>
          <radialGradient id={id("skin")} cx="35%" cy="30%" r="80%">
            <Stop at="0%" color={mix(SKIN, HI, 30)} />
            <Stop at="100%" color={mix(SKIN, WARM, 25)} />
          </radialGradient>
          <linearGradient id={id("neck")} x1="0" y1="0" x2="0" y2="1">
            <Stop at="0%" color={mix(SKIN, WARM, 40)} />
            <Stop at="100%" color={mix(SKIN, WARM, 15)} />
          </linearGradient>
          <linearGradient id={id("hair")} x1="0" y1="0" x2="1" y2="1">
            <Stop at="0%" color={mix(HAIR, HI, 22)} />
            <Stop at="100%" color={HAIR} />
          </linearGradient>
          {/* Casaco: cilindro, mais claro no meio-esquerda */}
          <linearGradient id={id("coat")} x1="0" y1="0" x2="1" y2="0">
            <Stop at="0%" color={mix(COAT, DEEP, 35)} />
            <Stop at="35%" color={mix(COAT, HI, 14)} />
            <Stop at="65%" color={COAT} />
            <Stop at="100%" color={mix(COAT, DEEP, 45)} />
          </linearGradient>
          <linearGradient id={id("shirt")} x1="0" y1="0" x2="0" y2="1">
            <Stop at="0%" color={mix(HI, WARM, 12)} />
            <Stop at="100%" color={HI} />
          </linearGradient>
          {/* Mesa: tampo com borda de luz, frente mais escura embaixo */}
          <linearGradient id={id("desk-top")} x1="0" y1="0" x2="0" y2="1">
            <Stop at="0%" color={mix("var(--color-line-strong)", HI, 28)} />
            <Stop at="100%" color={mix("var(--color-line-strong)", DEEP, 20)} />
          </linearGradient>
          <linearGradient id={id("desk-front")} x1="0" y1="0" x2="0" y2="1">
            <Stop at="0%" color={mix("var(--color-surface)", DEEP, 10)} />
            <Stop at="100%" color={mix("var(--color-surface)", DEEP, 2)} />
          </linearGradient>
          {/* Calça */}
          <linearGradient id={id("legs")} x1="0" y1="0" x2="1" y2="0">
            <Stop at="0%" color={mix(DEEP, HI, 12)} />
            <Stop at="35%" color={mix(DEEP, HI, 26)} />
            <Stop at="100%" color={mix(DEEP, HI, 8)} />
          </linearGradient>
          {/* Mate: a cuia redonda e o metal da virola e da bomba */}
          <radialGradient id={id("gourd")} cx="34%" cy="38%" r="75%">
            <Stop at="0%" color={mix(GOURD, HI, 38)} />
            <Stop at="45%" color={GOURD} />
            <Stop at="100%" color={mix(GOURD, DEEP, 55)} />
          </radialGradient>
          <linearGradient id={id("metal")} x1="0" y1="0" x2="1" y2="0">
            <Stop at="0%" color={mix(HI, DEEP, 45)} />
            <Stop at="30%" color={HI} />
            <Stop at="65%" color={METAL} />
            <Stop at="100%" color={mix(HI, DEEP, 60)} />
          </linearGradient>
          <clipPath id={id("gourd-clip")}>
            <path d="M434 163 C422 175 423 202 446 202 C469 202 470 175 458 163 Z" />
          </clipPath>
          <clipPath id={id("mouth")}>
            <ellipse cx="240" cy="163" rx="9" ry="7" />
          </clipPath>
        </defs>

        <rect width="480" height="270" fill={url("spot")} />

        {/* Lousa, com sombra na parede */}
        <rect x="28" y="28" width="250" height="112" rx="12" fill={WARM} opacity="0.18" filter={url("blur")} />
        <rect x="22" y="20" width="250" height="112" rx="10" fill={url("frame")} />
        <rect x="28" y="26" width="238" height="100" rx="6" fill={url("board")} />
        <path d="M34 32 L260 32" stroke={HI} strokeOpacity="0.12" strokeWidth="2" strokeLinecap="round" />
        <rect x="42" y="130" width="196" height="7" rx="3" fill={url("frame")} />
        <rect x="66" y="124" width="18" height="6" rx="2" fill={HI} />

        {/* Sombra do professor na parede */}
        <ellipse cx="360" cy="176" rx="46" ry="86" fill={WARM} opacity="0.16" filter={url("blur")} />

        {/* Pernas */}
        <path d="M311 224 L308 270 L341 270 L344 238 L347 270 L380 270 L377 224 Z" fill={url("legs")} />

        {/* Corpo, respirando de leve */}
        <g className={cn(ANIM, "origin-bottom animate-[sn-breathe_4s_ease-in-out_infinite]")}>
          {/* Braço que aponta para a lousa: acompanha a fala */}
          <g
            className={cn(
              "[transform-box:view-box] motion-reduce:animate-none",
              speaking && "animate-[sn-gesture_2.8s_ease-in-out_infinite]",
            )}
            style={{ transformOrigin: "316px 136px" }}
          >
            {/* mão aberta: quatro dedos e o polegar */}
            <path
              d="M264 151 L252.5 147 M263 148 L252 140.5 M265 145 L256.5 135 M268 144 L263.5 132.5 M272 148 L278 139.5"
              stroke={mix(SKIN, WARM, 9)}
              strokeWidth="4.6"
              strokeLinecap="round"
            />
            <ellipse cx="268" cy="149" rx="9" ry="8" transform="rotate(40 268 149)" fill={url("skin")} />
            <path d="M279 161 L273 154" stroke={HI} strokeWidth="13" />
            <Sleeve d="M317 136 Q304 156 296 178 L281 163" />
          </g>
          {/* Braço apoiado na mesa */}
          <Sleeve d="M372 136 Q389 152 391 170 L398 187" />

          <path
            d="M306 234 L309 188 Q301 154 306 137 Q312 121 334 116 L354 116 Q376 121 382 137 Q387 154 379 188 L382 234 Q344 240 306 234 Z"
            fill={url("coat")}
          />
          <path d="M313 146 Q315 132 328 125" fill="none" stroke={HI} strokeOpacity="0.28" strokeWidth="3" strokeLinecap="round" />
          <path d="M327 117 L344 158 L361 117 Z" fill={url("shirt")} />
          <path d="M327 117 L344 158 L338 163 L321 119 Z M361 117 L344 158 L350 163 L367 119 Z" fill={mix(COAT, DEEP, 28)} />
          <path d="M344 158 L344 237" stroke={mix(COAT, DEEP, 50)} strokeWidth="1.6" />
          <g fill={mix(COAT, DEEP, 60)}>
            <circle cx="349" cy="174" r="2" />
            <circle cx="349" cy="193" r="2" />
            <circle cx="349" cy="212" r="2" />
          </g>
          <path d="M316 208 L333 210 M355 210 L372 208" stroke={mix(COAT, DEEP, 45)} strokeWidth="2" strokeLinecap="round" />
          <path d="M334 94 L334 116 Q344 130 354 116 L354 94 Z" fill={url("neck")} />
          <path d="M333 114 L344 130 L337 135 L327 117 Z M355 114 L344 130 L351 135 L361 117 Z" fill={HI} />
        </g>

        {/* Cabeça */}
        <g transform="translate(152 -36.4) scale(0.8)">
          <g
            className={cn(
              ANIM,
              "origin-bottom",
              speaking && "animate-[sn-nod_1.6s_ease-in-out_infinite]",
            )}
          >
            <ellipse
              cx="246"
              cy="176"
              rx="26"
              ry="8"
              fill={WARM}
              opacity="0.22"
              filter={url("blur-sm")}
            />
            <ellipse cx="203" cy="142" rx="7" ry="10" fill={url("skin")} />
            <ellipse cx="277" cy="142" rx="7" ry="10" fill={url("skin")} />
            <ellipse cx="277" cy="143" rx="3" ry="5" fill={WARM} opacity="0.18" />
            <ellipse cx="240" cy="138" rx="37" ry="43" fill={url("face")} />
            {/* bochechas */}
            <ellipse
              cx="217"
              cy="153"
              rx="8"
              ry="5"
              fill="var(--color-accent)"
              opacity="0.18"
              filter={url("blur-sm")}
            />
            <ellipse
              cx="263"
              cy="153"
              rx="8"
              ry="5"
              fill="var(--color-accent)"
              opacity="0.18"
              filter={url("blur-sm")}
            />
            {/* cabelo, com o brilho em cima */}
            <path
              d="M202 136 C196 100 220 89 242 91 C268 92 286 108 278 138 C273 119 261 111 246 112 C231 113 216 119 209 132 Z"
              fill={url("hair")}
            />
            <path
              d="M218 104 Q236 95 256 99"
              fill="none"
              stroke={HI}
              strokeOpacity="0.3"
              strokeWidth="3"
              strokeLinecap="round"
            />
            {/* sobrancelhas */}
            <path
              d="M216 121 q9 -5 17 0 M247 121 q9 -5 17 0"
              fill="none"
              stroke={HAIR}
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            {/* olhos */}
            <g
              className={cn(
                ANIM,
                "origin-center animate-[sn-blink_5s_ease-in-out_infinite]",
              )}
            >
              <ellipse cx="225" cy="137" rx="5" ry="4.5" fill={HI} />
              <ellipse cx="255" cy="137" rx="5" ry="4.5" fill={HI} />
              <circle cx="225.5" cy="137.5" r="3" fill={DEEP} />
              <circle cx="255.5" cy="137.5" r="3" fill={DEEP} />
              <circle cx="224.3" cy="136.2" r="1" fill={HI} />
              <circle cx="254.3" cy="136.2" r="1" fill={HI} />
            </g>
            {/* óculos: lente com reflexo */}
            <rect
              x="212"
              y="127"
              width="26"
              height="20"
              rx="7"
              fill={HI}
              fillOpacity="0.14"
              stroke={DEEP}
              strokeWidth="2.6"
            />
            <rect
              x="242"
              y="127"
              width="26"
              height="20"
              rx="7"
              fill={HI}
              fillOpacity="0.14"
              stroke={DEEP}
              strokeWidth="2.6"
            />
            <path
              d="M238 135 q2 -2 4 0"
              fill="none"
              stroke={DEEP}
              strokeWidth="2.4"
            />
            <path
              d="M217 141 L224 131 M247 141 L254 131"
              stroke={HI}
              strokeOpacity="0.55"
              strokeWidth="2"
              strokeLinecap="round"
            />
            {/* nariz */}
            <path
              d="M241 143 q-5 8 1 10 q3 1 5 -1"
              fill="none"
              stroke={WARM}
              strokeOpacity="0.35"
              strokeWidth="2"
              strokeLinecap="round"
            />

            {/* boca */}
            {speaking ? (
              <g
                ref={mouth}
                className={cn(
                  ANIM,
                  "origin-top",
                  !synced &&
                    "animate-[sn-talk_0.34s_ease-in-out_infinite_alternate]",
                )}
                style={
                  synced
                    ? {
                        transform:
                          "scaleY(calc(0.15 + var(--pf-open, 0) * 0.95))",
                      }
                    : undefined
                }
              >
                <ellipse
                  cx="240"
                  cy="163"
                  rx="9"
                  ry="7"
                  fill={mix(DEEP, "var(--color-accent)", 22)}
                />
                <g clipPath={url("mouth")}>
                  <rect
                    x="230"
                    y="155"
                    width="20"
                    height="3.5"
                    rx="1.5"
                    fill={HI}
                  />
                  <ellipse
                    cx="240"
                    cy="171"
                    rx="6.5"
                    ry="4"
                    fill={mix("var(--color-accent)", SKIN, 35)}
                  />
                </g>
              </g>
            ) : (
              <path
                d="M228 159 q12 10 24 0"
                fill="none"
                stroke={mix(SKIN, WARM, 65)}
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            )}
          </g>
        </g>

        {/* Ponta da mesa, entrando pelo canto */}
        <rect x="408" y="212" width="80" height="60" fill={url("desk-front")} />
        <rect x="408" y="212" width="80" height="7" fill={DEEP} opacity="0.14" />
        <rect x="390" y="200" width="100" height="14" rx="5" fill={url("desk-top")} />
        <path d="M395 201.5 L480 201.5" stroke={HI} strokeOpacity="0.4" strokeWidth="1.5" strokeLinecap="round" />

        {/* Mão apoiada */}
        <ellipse cx="405" cy="202" rx="12" ry="3" fill={WARM} opacity="0.3" filter={url("blur-sm")} />
        <path d="M393 183 L403 187" stroke={HI} strokeWidth="5" strokeLinecap="round" />
        <path d="M394 190 Q396 184 403 186 Q415 191 416 198 Q416 202 410 202 L398 202 Q392 200 394 190 Z" fill={url("skin")} />
        <path d="M404 201 L403 197 M409.5 201 L408.5 197.5" stroke={WARM} strokeOpacity="0.3" strokeWidth="1.2" strokeLinecap="round" />

        {/* Mate: cuia, virola de metal, erva e bomba */}
        <ellipse cx="450" cy="202" rx="22" ry="3" fill={WARM} opacity="0.35" filter={url("blur-sm")} />
        <path d="M434 163 C422 175 423 202 446 202 C469 202 470 175 458 163 Z" fill={url("gourd")} />
        <path
          d="M426 180 Q446 187 466 180 M426 186 Q446 193 466 186"
          clipPath={url("gourd-clip")}
          fill="none"
          stroke={mix(GOURD, HI, 45)}
          strokeOpacity="0.7"
          strokeWidth="1.1"
        />
        <path d="M431 174 Q428 181 430 189" fill="none" stroke={HI} strokeOpacity="0.45" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M430 157 L431 164 Q446 169 461 164 L462 157 Z" fill={url("metal")} />
        <ellipse cx="446" cy="157" rx="16" ry="4.6" fill={url("metal")} />
        <ellipse cx="446" cy="157" rx="13.4" ry="3.4" fill={mix(YERBA, DEEP, 35)} />
        <path d="M433 157 Q438 150 446 152 Q455 153 459 157 Q446 161 433 157 Z" fill={YERBA} />
        <path d="M451 155 L461 125 Q463 119 470 118" fill="none" stroke={mix(HI, DEEP, 55)} strokeWidth="3.6" strokeLinecap="round" />
        <path d="M450.6 154.6 L460.6 124.6 Q462.6 118.6 469.6 117.6" fill="none" stroke={HI} strokeWidth="1.5" strokeLinecap="round" />
        <path d="M456 140 L459.5 141.2" stroke={mix(HI, DEEP, 40)} strokeWidth="4.6" strokeLinecap="round" />
      </svg>

      {/* Texto da lousa, por cima do desenho */}
      <div className="absolute left-[5.8%] top-[9.6%] w-[49.6%] h-[37%] px-[2.5%] flex flex-col items-center justify-center gap-1 text-center text-bg pointer-events-none">
        <span className="w-full line-clamp-2 break-words font-display font-semibold text-[clamp(14px,4vw,21px)] leading-tight">
          {boardTitle}
        </span>
        {boardSubtitle ? (
          <span className="w-full truncate font-display font-medium text-[clamp(11px,3vw,15px)] leading-tight opacity-80">
            {boardSubtitle}
          </span>
        ) : null}
      </div>

      {badge ? (
        <span className="absolute left-3 bottom-3 px-2 py-[2px] rounded-full bg-surface border border-line font-sans font-semibold text-[12px] leading-4 text-ink tabular-nums">
          {badge}
        </span>
      ) : null}
    </div>
  );
}

/** O balão de fala embaixo da cena, com a ponta virada para o professor: o nome do professor e o que ele está dizendo. */
export function ProfessorBubble({
  text,
  lang,
  children,
}: {
  text: string;
  /** O idioma do texto, que pode não ser o da página (leitor de tela). */
  lang?: string;
  children?: React.ReactNode;
}) {
  const t = useTranslations("oral");
  return (
    <div className="relative -mt-2 mx-2 md:mx-6 grid gap-1 px-4 py-3 rounded-lg border border-line bg-surface shadow-sm">
      <span
        aria-hidden
        className="absolute left-[73%] -top-[7px] size-3 -translate-x-1/2 rotate-45 border-l border-t border-line bg-surface"
      />
      <span className="font-sans font-semibold text-[12px] leading-4 text-ink-muted">
        {t("professorName")}
      </span>
      <p
        aria-live="polite"
        lang={lang}
        className="m-0 font-sans font-medium text-[17px] leading-[26px] text-ink text-pretty"
      >
        {text}
      </p>
      {children}
    </div>
  );
}
