"use client";

import { useId, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Lock } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { TextField } from "@/components/ui/TextField";
import { isApiError } from "@/lib/api/base";
import { useChangePassword } from "@/lib/api/useMe";
import type { ValidationT } from "@/components/auth/schemas";

function makeSchema(t: ValidationT) {
  return z
    .object({
      currentPassword: z.string().min(1, t("currentPasswordRequired")),
      newPassword: z.string().min(8, t("passwordMin")).max(100, t("passwordMax")),
      confirm: z.string().min(1, t("confirmRequired")),
    })
    .refine((v) => v.newPassword === v.confirm, { path: ["confirm"], message: t("passwordsDiffer") })
    .refine((v) => v.newPassword !== v.currentPassword, {
      path: ["newPassword"],
      message: t("sameAsCurrent"),
    });
}

type Values = z.infer<ReturnType<typeof makeSchema>>;

export type ChangePasswordDialogProps = {
  open: boolean;
  onClose: () => void;
  onChanged: () => void;
};

/** Trocar senha (tela 25): modal no desktop, folha presa ao fundo no celular. */
export function ChangePasswordDialog(props: ChangePasswordDialogProps) {
  // Monta só aberto: cada abertura começa limpa.
  return props.open ? <Body {...props} /> : null;
}

function Body({ open, onClose, onChanged }: ChangePasswordDialogProps) {
  const formId = useId();
  const change = useChangePassword();
  const t = useTranslations();
  const tv = useTranslations("validation");
  const schema = useMemo(() => makeSchema(tv), [tv]);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  const submit = handleSubmit((values) => {
    change.mutate(
      { currentPassword: values.currentPassword, newPassword: values.newPassword },
      {
        onSuccess: () => {
          onClose();
          onChanged();
        },
        onError: (err) => {
          if (isApiError(err) && err.code === "CURRENT_PASSWORD_WRONG") {
            setError("currentPassword", { message: t("profile.currentPasswordWrong") });
          } else if (isApiError(err) && err.code === "NEW_PASSWORD_SAME_AS_CURRENT") {
            setError("newPassword", { message: t("validation.sameAsCurrent") });
          } else if (isApiError(err) && err.fields.newPassword) {
            setError("newPassword", { message: t("validation.passwordMin") });
          } else {
            setError("root", { message: t("profile.changePasswordFailed") });
          }
        },
      },
    );
  });

  const lock = <Lock strokeWidth={1.75} />;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("profile.changePassword")}
      size="form"
      description={t("profile.changePasswordDescription")}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={change.isPending}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form={formId} variant="primary" loading={change.isPending} loadingText={t("common.saving")}>
            {t("profile.saveNewPassword")}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} noValidate className="grid gap-4">
        <TextField
          label={t("fields.currentPassword")}
          type="password"
          autoComplete="current-password"
          leftIcon={lock}
          error={errors.currentPassword?.message}
          {...register("currentPassword")}
        />
        <TextField
          label={t("fields.newPassword")}
          type="password"
          autoComplete="new-password"
          placeholder={t("fields.passwordHintPlaceholder")}
          leftIcon={lock}
          hint={t("fields.passwordHint")}
          error={errors.newPassword?.message}
          {...register("newPassword")}
        />
        <TextField
          label={t("fields.repeatNewPassword")}
          type="password"
          autoComplete="new-password"
          leftIcon={lock}
          error={errors.confirm?.message}
          {...register("confirm")}
        />
        {errors.root ? (
          <p role="alert" className="m-0 px-3 py-2 rounded-md bg-danger-soft text-danger font-sans font-medium text-[13px] leading-[18px]">
            {errors.root.message}
          </p>
        ) : null}
      </form>
    </Dialog>
  );
}
