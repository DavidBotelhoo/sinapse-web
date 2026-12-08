"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { isApiError } from "@/lib/api/base";
import { useRemoveAvatar, useUploadAvatar } from "@/lib/api/useMe";

const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

/** Trocar e remover a foto, com a checagem de tipo e tamanho antes de enviar. */
export function useAvatarActions() {
  const upload = useUploadAvatar();
  const remove = useRemoveAvatar();
  const [error, setError] = useState<string | null>(null);
  const t = useTranslations("profile");

  function pick(file: File) {
    setError(null);
    if (!TYPES.has(file.type)) return setError(t("photoFormat"));
    if (file.size > MAX_BYTES) return setError(t("photoTooLarge"));
    upload.mutate(file, {
      onError: (err) =>
        setError(
          isApiError(err) && err.code === "AVATAR_TOO_LARGE"
            ? t("photoTooLarge")
            : isApiError(err) && err.code === "AVATAR_FORMAT"
              ? t("photoFormat")
              : t("photoUploadFailed"),
        ),
    });
  }

  function removePhoto() {
    setError(null);
    remove.mutate(undefined, { onError: () => setError(t("photoRemoveFailed")) });
  }

  return { pick, removePhoto, uploading: upload.isPending, removing: remove.isPending, error };
}
