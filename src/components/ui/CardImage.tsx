"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { Maximize2, Minus, Plus, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";

/** Imagem de um lado do card, como a API devolve (as URLs exigem o cookie de sessão). */
export type CardImageData = {
  url: string;
  thumbUrl: string;
  width: number;
  height: number;
};

const MIN_ZOOM = 1;
const MAX_ZOOM = 6;
const STEP = 1.5;
const DOUBLE_TAP_ZOOM = 2.5;

const clampZoom = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));

const FOCUSABLE = "button:not([disabled])";

/**
 * A imagem dentro do card. Tocar em qualquer parte dela abre a versão ampliada e nunca vira o
 * card (opção B): o clique e as teclas param aqui.
 */
export function CardImageButton({
  image,
  alt,
  onOpen,
  className,
}: {
  image: CardImageData;
  alt: string;
  onOpen: () => void;
  className?: string;
}) {
  const t = useTranslations("ui");
  return (
    <button
      type="button"
      aria-label={t("enlargeImage")}
      onClick={(e) => {
        e.stopPropagation();
        onOpen();
      }}
      onKeyDown={(e) => e.stopPropagation()}
      className={cn(
        "group/img relative block mx-auto min-h-11 min-w-11 max-w-full p-0 border-0 rounded-md bg-surface-2 cursor-zoom-in overflow-hidden",
        className,
      )}
    >
      <Image
        src={image.url}
        alt={alt}
        width={image.width}
        height={image.height}
        unoptimized
        draggable={false}
        className="block w-auto h-auto max-w-full max-h-[min(40dvh,360px)] object-contain"
      />
      <span
        aria-hidden
        className="absolute right-2 bottom-2 grid place-items-center size-8 rounded-full bg-surface text-ink shadow-sm opacity-90 group-hover/img:opacity-100 [&_svg]:size-4"
      >
        <Maximize2 strokeWidth={1.75} />
      </span>
    </button>
  );
}

/** Miniatura quadrada (verso do card: a imagem da pergunta repetida). Também amplia. */
export function CardImageThumb({
  image,
  alt,
  onOpen,
  className,
}: {
  image: CardImageData;
  alt: string;
  onOpen: () => void;
  className?: string;
}) {
  const t = useTranslations("ui");
  return (
    <button
      type="button"
      aria-label={t("enlargeImage")}
      onClick={(e) => {
        e.stopPropagation();
        onOpen();
      }}
      onKeyDown={(e) => e.stopPropagation()}
      className={cn(
        "shrink-0 size-11 p-0 border border-line rounded-sm bg-surface-2 cursor-zoom-in overflow-hidden",
        className,
      )}
    >
      <Image
        src={image.thumbUrl}
        alt={alt}
        width={88}
        height={88}
        unoptimized
        draggable={false}
        className="size-full object-cover"
      />
    </button>
  );
}

/**
 * Imagem ampliada, por cima de tudo. Zoom com os botões, + e -, duplo clique, pinça (celular) e
 * pinça do trackpad; arrastar move a imagem ampliada. Esc fecha. Enquanto aberta, nenhuma tecla
 * chega à sessão de estudo (Espaço não vira o card, 1 a 4 não avaliam).
 */
export function ImageLightbox({
  image,
  alt,
  onClose,
}: {
  image: CardImageData | null;
  alt: string;
  onClose: () => void;
}) {
  if (!image || typeof document === "undefined") return null;
  return createPortal(<LightboxContent image={image} alt={alt} onClose={onClose} />, document.body);
}

function LightboxContent({
  image,
  alt,
  onClose,
}: {
  image: CardImageData;
  alt: string;
  onClose: () => void;
}) {
  const t = useTranslations("ui");
  const rootRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [zoom, setZoom] = useState(1);
  // Zoom atual para os ouvintes nativos (teclas, pinça), sem recriá-los a cada mudança.
  const zoomRef = useRef(1);
  const [fit, setFit] = useState<{ w: number; h: number } | null>(null);
  // Ponto (0..1 do conteúdo) que deve ficar parado na tela quando o zoom muda.
  const anchor = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const prevZoom = useRef(1);

  // Tamanho da imagem "inteira na tela": a base do zoom.
  useLayoutEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const measure = () => {
      const pad = 32;
      const vw = Math.max(1, el.clientWidth - pad);
      const vh = Math.max(1, el.clientHeight - pad);
      const scale = Math.min(vw / image.width, vh / image.height, 1);
      setFit({ w: image.width * scale, h: image.height * scale });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [image.width, image.height]);

  // Foco no fechar ao abrir; volta para quem abriu ao fechar. A página atrás não rola.
  useEffect(() => {
    const last = document.activeElement as HTMLElement | null;
    closeRef.current?.focus({ preventScroll: true });
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
      last?.focus({ preventScroll: true });
    };
  }, []);

  const zoomTo = useCallback((next: number, at?: { clientX: number; clientY: number }) => {
    const el = viewportRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      const px = at ? at.clientX - rect.left : el.clientWidth / 2;
      const py = at ? at.clientY - rect.top : el.clientHeight / 2;
      anchor.current = {
        x: (el.scrollLeft + px) / Math.max(1, el.scrollWidth),
        y: (el.scrollTop + py) / Math.max(1, el.scrollHeight),
        px,
        py,
      };
    }
    setZoom(clampZoom(next));
  }, []);

  // Mantém o ponto do gesto (ou o centro) no lugar depois do zoom.
  useLayoutEffect(() => {
    zoomRef.current = zoom;
    const el = viewportRef.current;
    const a = anchor.current;
    if (!el || !a || prevZoom.current === zoom) {
      prevZoom.current = zoom;
      return;
    }
    el.scrollLeft = a.x * el.scrollWidth - a.px;
    el.scrollTop = a.y * el.scrollHeight - a.py;
    prevZoom.current = zoom;
    anchor.current = null;
  }, [zoom]);

  // Teclas: capturadas antes de qualquer outro ouvinte da página.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const root = rootRef.current;
      if (!root) return;
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key === "Tab") {
        const nodes = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE));
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        const active = document.activeElement;
        if (first && last) {
          if (e.shiftKey && (active === first || !root.contains(active))) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && (active === last || !root.contains(active))) {
            e.preventDefault();
            first.focus();
          }
        }
        e.stopPropagation();
        return;
      }
      if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        zoomTo(zoomRef.current * STEP);
      } else if (e.key === "-" || e.key === "_") {
        e.preventDefault();
        zoomTo(zoomRef.current / STEP);
      } else if (e.key === "0") {
        e.preventDefault();
        zoomTo(1);
      }
      // Espaço e Enter seguem para o botão focado (clique), mas não para a sessão atrás.
      e.stopPropagation();
    }
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose, zoomTo]);

  // Pinça no celular e no trackpad. Um dedo só rola (move a imagem ampliada) normalmente.
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    let pinch: { dist: number; zoom: number } | null = null;
    const distance = (t: TouchList) =>
      Math.hypot(t[0]!.clientX - t[1]!.clientX, t[0]!.clientY - t[1]!.clientY);
    const middle = (t: TouchList) => ({
      clientX: (t[0]!.clientX + t[1]!.clientX) / 2,
      clientY: (t[0]!.clientY + t[1]!.clientY) / 2,
    });
    function onTouchStart(e: TouchEvent) {
      if (e.touches.length === 2) pinch = { dist: distance(e.touches), zoom: zoomRef.current };
    }
    function onTouchMove(e: TouchEvent) {
      if (!pinch || e.touches.length !== 2) return;
      e.preventDefault();
      zoomTo((pinch.zoom * distance(e.touches)) / pinch.dist, middle(e.touches));
    }
    function onTouchEnd(e: TouchEvent) {
      if (e.touches.length < 2) pinch = null;
    }
    function onWheel(e: WheelEvent) {
      // Pinça do trackpad chega como wheel com ctrlKey.
      if (!e.ctrlKey) return;
      e.preventDefault();
      zoomTo(zoomRef.current * Math.exp(-e.deltaY / 100), e);
    }
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd);
    el.addEventListener("touchcancel", onTouchEnd);
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("touchcancel", onTouchEnd);
      el.removeEventListener("wheel", onWheel);
    };
  }, [zoomTo]);

  // Arrastar com o mouse move a imagem ampliada (no toque, a rolagem nativa já faz isso).
  const drag = useRef<{ x: number; y: number; left: number; top: number; moved: boolean } | null>(
    null,
  );
  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse" || e.button !== 0 || zoom === 1) return;
    const el = viewportRef.current!;
    drag.current = { x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop, moved: false };
    el.setPointerCapture(e.pointerId);
  }
  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d) return;
    const el = viewportRef.current!;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (Math.abs(dx) + Math.abs(dy) > 3) d.moved = true;
    el.scrollLeft = d.left - dx;
    el.scrollTop = d.top - dy;
  }
  function onPointerUp() {
    drag.current = null;
  }

  const w = fit ? fit.w * zoom : undefined;
  const h = fit ? fit.h * zoom : undefined;
  const iconBtn =
    "grid place-items-center size-11 rounded-full border-0 bg-surface-2 text-ink cursor-pointer hover:bg-line disabled:opacity-40 disabled:cursor-default [&_svg]:size-5";

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label={t("imageViewer")}
      // Pelo portal, o clique ainda sobe pela árvore do React até o card: para aqui para não virá-lo.
      onClick={(e) => e.stopPropagation()}
      className="fixed inset-0 z-[60] flex flex-col bg-bg animate-[sn-fade-in_var(--dur-base)_linear]"
    >
      <div className="flex items-center justify-between gap-2 px-3 py-2 pt-[calc(env(safe-area-inset-top,0px)+8px)]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={t("zoomOut")}
            className={iconBtn}
            disabled={zoom <= MIN_ZOOM}
            onClick={() => zoomTo(zoom / STEP)}
          >
            <Minus aria-hidden strokeWidth={1.75} />
          </button>
          <button
            type="button"
            aria-label={t("resetZoom")}
            onClick={() => zoomTo(1)}
            className="min-w-16 h-11 px-2 rounded-full border-0 bg-transparent font-sans font-semibold text-[13px] text-ink-muted tabular-nums cursor-pointer hover:bg-surface-2"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            aria-label={t("zoomIn")}
            className={iconBtn}
            disabled={zoom >= MAX_ZOOM}
            onClick={() => zoomTo(zoom * STEP)}
          >
            <Plus aria-hidden strokeWidth={1.75} />
          </button>
        </div>
        <button ref={closeRef} type="button" aria-label={t("closeImage")} className={iconBtn} onClick={onClose}>
          <X aria-hidden strokeWidth={1.75} />
        </button>
      </div>

      <div
        ref={viewportRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={(e) => zoomTo(zoom > 1 ? 1 : DOUBLE_TAP_ZOOM, e)}
        onClick={(e) => {
          // Toque fora da imagem, sem zoom, fecha (como em qualquer visualizador).
          if (e.target === e.currentTarget || (e.target as HTMLElement).dataset.backdrop) {
            if (zoom === 1) onClose();
          }
        }}
        className={cn(
          "flex-1 min-h-0 overflow-auto overscroll-contain [touch-action:pan-x_pan-y] [scrollbar-width:thin]",
          zoom > 1 ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in",
        )}
      >
        <div
          data-backdrop="1"
          className="grid place-items-center min-w-full min-h-full p-4 w-max"
        >
          <Image
            src={image.url}
            alt={alt}
            width={image.width}
            height={image.height}
            unoptimized
            draggable={false}
            style={w && h ? { width: w, height: h } : undefined}
            className="block max-w-none select-none rounded-sm"
          />
        </div>
      </div>
    </div>
  );
}
