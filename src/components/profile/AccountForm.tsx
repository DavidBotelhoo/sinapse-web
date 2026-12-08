"use client";

import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Camera, Lock, Mail } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { EditableAvatar } from "@/components/ui/Avatar";
import { TextField } from "@/components/ui/TextField";
import { useCurrentUser } from "@/components/app/MeProvider";
import { isApiError } from "@/lib/api/base";
import { useUpdateMe } from "@/lib/api/useMe";
import { ProfileCard, ProfileStatus } from "./ProfileCard";
import { useAvatarActions } from "./useAvatarActions";
import type { ValidationT } from "@/components/auth/schemas";

function makeSchema(t: ValidationT) {
  return z.object({
    firstName: z.string().trim().min(1, t("firstNameRequired")).max(80, t("maxChars", { max: 80 })),
    lastName: z.string().trim().min(1, t("lastNameRequired")).max(120, t("maxChars", { max: 120 })),
  });
}

type Values = z.infer<ReturnType<typeof makeSchema>>;

/** "Foto e nome" (desktop) / "Seus dados" (celular): foto, nome, sobrenome e email só leitura. */
export function AccountForm() {
  const me = useCurrentUser();
  const update = useUpdateMe();
  const avatar = useAvatarActions();
  const [saved, setSaved] = useState(false);
  const t = useTranslations();
  const tv = useTranslations("validation");
  const schema = useMemo(() => makeSchema(tv), [tv]);
  const fullName = `${me.firstName} ${me.lastName}`;

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { firstName: me.firstName, lastName: me.lastName },
  });

  const submit = handleSubmit((values) => {
    // Sem mudança, nada a enviar (o botão fica ativo, como na tela 24).
    if (!isDirty) return;
    setSaved(false);
    update.mutate(values, {
      onSuccess: (next) => {
        reset({ firstName: next.firstName, lastName: next.lastName });
        setSaved(true);
      },
      onError: (err) => {
        if (isApiError(err) && err.fields.firstName) setError("firstName", { message: t("profile.checkFirstName") });
        else if (isApiError(err) && err.fields.lastName) setError("lastName", { message: t("profile.checkLastName") });
        else setError("root", { message: t("profile.saveFailed") });
      },
    });
  });

  return (
    <ProfileCard
      titleId="pf-dados"
      title={
        <>
          <span className="max-md:hidden">{t("profile.photoAndName")}</span>
          <span className="md:hidden">{t("profile.yourData")}</span>
        </>
      }
      subtitle={<span className="max-md:hidden">{t("profile.communityNote")}</span>}
    >
      {/* No celular, a foto fica no cabeçalho da página. */}
      <div className="max-md:hidden flex flex-wrap items-center gap-4">
        <EditableAvatar name={fullName} src={me.avatarUrl} size="xl" onPick={avatar.pick} />
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            <label
              className="inline-flex items-center gap-2 h-control-sm px-4 rounded-sm border border-line-strong bg-surface font-sans font-semibold text-[14px] leading-none text-ink cursor-pointer hover:bg-surface-2 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus [&_svg]:size-[18px]"
            >
              <Camera aria-hidden strokeWidth={1.75} />
              {avatar.uploading ? t("profile.uploading") : t("profile.changePhoto")}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) avatar.pick(file);
                  e.target.value = "";
                }}
              />
            </label>
            {me.avatarUrl ? (
              <Button variant="ghost" size="sm" onClick={avatar.removePhoto} loading={avatar.removing} loadingText={t("profile.removing")}>
                <span className="text-ink-muted">{t("profile.remove")}</span>
              </Button>
            ) : null}
          </div>
          <p className="m-0 font-sans font-medium text-[12px] leading-4 text-ink-muted">
            {t("profile.photoHint")}
          </p>
          {avatar.error ? <ProfileStatus tone="danger">{avatar.error}</ProfileStatus> : null}
        </div>
      </div>

      <form onSubmit={submit} noValidate className="grid gap-4">
        <div className="grid gap-4 md:grid-cols-2 md:gap-3">
          <TextField
            label={t("fields.firstName")}
            autoComplete="given-name"
            error={errors.firstName?.message}
            {...register("firstName")}
          />
          <TextField
            label={t("fields.lastName")}
            autoComplete="family-name"
            error={errors.lastName?.message}
            {...register("lastName")}
          />
        </div>
        <TextField
          label={t("fields.email")}
          type="email"
          value={me.email}
          readOnly
          leftIcon={<Mail strokeWidth={1.75} />}
          rightIcon={<Lock strokeWidth={1.75} />}
          hint={t("profile.emailHint")}
        />
        <div className="flex flex-wrap items-center justify-end gap-3">
          {saved && !isDirty ? <ProfileStatus>{t("profile.saved")}</ProfileStatus> : null}
          {errors.root ? <ProfileStatus tone="danger">{errors.root.message}</ProfileStatus> : null}
          <Button
            type="submit"
            variant="primary"
            loading={update.isPending}
            loadingText={t("common.saving")}
            className="max-md:w-full"
          >
            {t("profile.saveChanges")}
          </Button>
        </div>
      </form>
    </ProfileCard>
  );
}
