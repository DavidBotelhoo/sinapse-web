"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Form, PasswordField } from "@/components/ui/TextField";
import { Button } from "@/components/ui/Button";
import { api } from "@/lib/api/client";
import { isApiError } from "@/lib/api/base";
import { resetSchema, type ResetValues } from "./schemas";

export function ResetForm({ token }: { token: string }) {
  const router = useRouter();
  const [topError, setTopError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const t = useTranslations();
  const tv = useTranslations("validation");
  const schema = useMemo(() => resetSchema(tv), [tv]);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetValues>({
    resolver: zodResolver(schema),
    mode: "onBlur",
    defaultValues: { password: "", confirm: "" },
  });

  const mutation = useMutation({
    mutationFn: async (values: ResetValues) => {
      await api.POST("/v1/auth/reset-password", {
        body: { token, password: values.password },
      });
    },
    onSuccess: () => setDone(true),
    onError: (err) => {
      if (!isApiError(err)) {
        setTopError(t("common.connectionError"));
        return;
      }
      if (err.code === "INVALID_TOKEN" || err.code === "TOKEN_EXPIRED") {
        setTopError(t("auth.resetExpired"));
        return;
      }
      if (Object.keys(err.fields).length > 0) {
        for (const [field, message] of Object.entries(err.fields)) {
          if (field === "password") setError("password", { message });
        }
        return;
      }
      setTopError(err.message);
    },
  });

  if (done) {
    return (
      <div className="grid gap-4">
        <p className="m-0 font-sans text-body-lg text-ink">
          {t("auth.resetDone")}
        </p>
        <Button variant="primary" onClick={() => router.replace("/entrar")}>
          {t("auth.goToSignIn")}
        </Button>
      </div>
    );
  }

  return (
    <Form
      onSubmit={handleSubmit((values) => {
        setTopError(null);
        mutation.mutate(values);
      })}
    >
      {topError ? (
        <p
          role="alert"
          className="m-0 px-3 py-2 rounded-md bg-danger-soft text-danger font-sans font-medium text-[13px] leading-[18px]"
        >
          {topError}
        </p>
      ) : null}
      <PasswordField
        label={t("fields.newPassword")}
        autoComplete="new-password"
        placeholder={t("fields.newPasswordPlaceholder")}
        hint={t("fields.passwordHint")}
        error={errors.password?.message}
        {...register("password")}
      />
      <PasswordField
        label={t("fields.repeatNewPassword")}
        autoComplete="new-password"
        placeholder={t("fields.repeatNewPassword")}
        error={errors.confirm?.message}
        {...register("confirm")}
      />
      <Button type="submit" variant="primary" block loading={isSubmitting || mutation.isPending} loadingText={t("auth.resetSaving")}>
        {t("auth.resetSubmit")}
      </Button>
      <p className="m-0 text-center font-sans text-body text-ink-muted">
        <Link
          href="/entrar"
          className="text-primary underline underline-offset-4 hover:text-primary-hover"
        >
          {t("auth.backToSignIn")}
        </Link>
      </p>
    </Form>
  );
}
