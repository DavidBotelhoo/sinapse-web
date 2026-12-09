"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ClipboardEvent, type ReactNode } from "react";
import Image from "next/image";
import { ImagePlus, LoaderCircle, RefreshCw, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { CardImageThumb, ImageLightbox } from "@/components/ui/CardImage";
import { isApiError } from "@/lib/api/base";
import { uploadCardImage, type CardImage } from "@/lib/api/cards";
import { cn } from "@/lib/cn";

export const CARD_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_CARD_IMAGE_BYTES = 10 * 1024 * 1024;

const isAccepted = (file: File) => (CARD_IMAGE_TYPES as ReadonlyArray<string>).includes(file.type);

function firstImage(files: Iterable<File> | ArrayLike<File> | null | undefined): File | null {
  if (!files) return null;
  for (const file of Array.from(files)) if (file.type.startsWith("image/")) return file;
  return null;
}

export type CardSideFieldProps = {
  /** id do campo de texto (o rótulo aponta para ele). */
  inputId: string;
  label: string;
  /** Texto alternativo da imagem ("Imagem da pergunta"). */
  imageAlt: string;
  image: CardImage | null | undefined;
  onImageChange: (image: CardImage | null) => void;
  /** Avisa quando começa e termina um envio (para segurar o salvar enquanto isso). */
  onBusyChange?: (busy: boolean) => void;
  disabled?: boolean;
  /** O campo de texto. Colar uma imagem nele (o evento sobe até aqui) envia a imagem. */
  children: ReactNode;
  className?: string;
};

/**
 * Um lado do card no editor: rótulo, o campo de texto e a imagem opcional embaixo. A imagem entra
 * pelo botão "Adicionar imagem", colando (Ctrl/⌘ + V) no campo ou arrastando para o bloco.
 * Envia na hora (POST /card-images) e devolve a imagem pronta em `onImageChange`.
 */
export function CardSideField({
  inputId,
  label,
  imageAlt,
  image,
  onImageChange,
  onBusyChange,
  disabled,
  children,
  className,
}: CardSideFieldProps) {
  const t = useTranslations("decks");
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const dragDepth = useRef(0);

  // As funções do pai mudam a cada render; o envio termina depois e precisa das atuais.
  const callbacks = useRef({ onImageChange, onBusyChange });
  useLayoutEffect(() => {
    callbacks.current = { onImageChange, onBusyChange };
  });
  // Saiu da tela no meio do envio (página trocada, modal fechado): não segura o salvar.
  const busy = useRef(false);
  useEffect(
    () => () => {
      if (busy.current) callbacks.current.onBusyChange?.(false);
    },
    [],
  );

  const uploading = preview !== null;
  const locked = disabled || uploading;

  async function pick(file: File) {
    if (locked) return;
    setError(null);
    if (!isAccepted(file)) {
      setError(t("imageFormat"));
      return;
    }
    if (file.size > MAX_CARD_IMAGE_BYTES) {
      setError(t("imageTooLarge"));
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    busy.current = true;
    callbacks.current.onBusyChange?.(true);
    try {
      const uploaded = await uploadCardImage(file);
      callbacks.current.onImageChange(uploaded);
    } catch (err) {
      setError(isApiError(err) ? err.message : t("imageUploadFailed"));
    } finally {
      URL.revokeObjectURL(url);
      setPreview(null);
      busy.current = false;
      callbacks.current.onBusyChange?.(false);
    }
  }

  function onPaste(e: ClipboardEvent<HTMLElement>) {
    const file = firstImage(e.clipboardData?.files);
    if (!file) return; // texto: cola normalmente
    e.preventDefault();
    void pick(file);
  }

  const hasFiles = (e: React.DragEvent) => Array.from(e.dataTransfer.types).includes("Files");

  return (
    <div
      onPaste={onPaste}
      onDragEnter={(e) => {
        if (locked || !hasFiles(e)) return;
        e.preventDefault();
        dragDepth.current += 1;
        setDragging(true);
      }}
      onDragOver={(e) => {
        if (locked || !hasFiles(e)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "copy";
      }}
      onDragLeave={() => {
        dragDepth.current = Math.max(0, dragDepth.current - 1);
        if (dragDepth.current === 0) setDragging(false);
      }}
      onDrop={(e) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        dragDepth.current = 0;
        setDragging(false);
        const file = firstImage(e.dataTransfer.files);
        if (file) void pick(file);
        else setError(t("imageFormat"));
      }}
      className={cn(
        "grid gap-[6px] rounded-md transition-shadow duration-(--dur-fast)",
        dragging && "outline-2 outline-dashed outline-primary outline-offset-4",
        className,
      )}
    >
      <label htmlFor={inputId} className="font-sans font-semibold text-[13px] leading-[18px] text-ink-muted">
        {label}
      </label>
      {children}

      <div className="flex flex-wrap items-center gap-2 min-h-11">
        {uploading ? (
          <>
            <span className="relative shrink-0 size-11 rounded-sm overflow-hidden border border-line bg-surface-2">
              <Image src={preview} alt="" width={88} height={88} unoptimized className="size-full object-cover opacity-60" />
              <LoaderCircle
                aria-hidden
                strokeWidth={1.75}
                className="absolute inset-0 m-auto size-5 text-ink animate-spin motion-reduce:animate-none"
              />
            </span>
            <span role="status" className="font-sans font-medium text-[13px] leading-[18px] text-ink-muted">
              {t("imageUploading")}
            </span>
          </>
        ) : image ? (
          <>
            <CardImageThumb image={image} alt={imageAlt} onOpen={() => setZoomed(true)} />
            <Button
              variant="ghost"
              size="sm"
              iconLeft={<RefreshCw strokeWidth={1.75} className="size-[18px]" />}
              onClick={() => fileRef.current?.click()}
              disabled={disabled}
            >
              {t("replaceImage")}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              iconLeft={<X strokeWidth={1.75} className="size-[18px]" />}
              onClick={() => {
                setError(null);
                onImageChange(null);
              }}
              disabled={disabled}
            >
              {t("removeImage")}
            </Button>
          </>
        ) : (
          <>
            <Button
              variant="ghost"
              size="sm"
              iconLeft={<ImagePlus strokeWidth={1.75} className="size-[18px]" />}
              onClick={() => fileRef.current?.click()}
              disabled={disabled}
              className="-ml-2"
            >
              {t("addImage")}
            </Button>
            <span className="max-sm:hidden font-sans font-medium text-[12px] leading-4 text-ink-faint">
              {t("addImageHint")}
            </span>
          </>
        )}
        <input
          ref={fileRef}
          type="file"
          accept={CARD_IMAGE_TYPES.join(",")}
          hidden
          tabIndex={-1}
          aria-label={t("addImage")}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void pick(file);
          }}
        />
      </div>

      {error ? (
        <p role="alert" className="m-0 font-sans font-medium text-[13px] leading-[18px] text-danger">
          {error}
        </p>
      ) : null}

      <ImageLightbox image={zoomed && image ? image : null} alt={imageAlt} onClose={() => setZoomed(false)} />
    </div>
  );
}
