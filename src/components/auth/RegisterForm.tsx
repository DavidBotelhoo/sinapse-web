"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Mail } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  FieldRow,
  Form,
  PasswordField,
  TextField,
} from "@/components/ui/TextField";
import { Button } from "@/components/ui/Button";
import { api } from "@/lib/api/client";
import { isApiError } from "@/lib/api/base";
import { registerSchema, type RegisterValues } from "./schemas";
import { goAfterSignIn } from "./afterSignIn";

export function RegisterForm({ focusOnMount }: { focusOnMount?: boolean }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const firstNameRef = useRef<HTMLInputElement>(null);
  const [topError, setTopError] = useState<string | null>(null);
  const t = useTranslations();
  const tv = useTranslations("validation");
  const schema = useMemo(() => registerSchema(tv), [tv]);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(schema),
    mode: "onBlur",
    defaultValues: { firstName: "", lastName: "", email: "", password: "" },
  });

  useEffect(() => {
    if (focusOnMount) firstNameRef.current?.focus({ preventScroll: true });
  }, [focusOnMount]);

  const mutation = useMutation({
    mutationFn: async (values: RegisterValues) => {
      const { data } = await api.POST("/v1/auth/register", { body: values });
      return data;
    },
    onSuccess: async (data) => {
      await queryClient.invalidateQueries({ queryKey: ["me"] });
      if (data) queryClient.setQueryData(["me"], data);
      goAfterSignIn(router, "/inicio", data?.language);
    },
    onError: (err) => {
      if (!isApiError(err)) {
        setTopError(t("common.connectionError"));
        return;
      }
      if (err.code === "EMAIL_TAKEN" || err.status === 409) {
        setError("email", { message: t("auth.emailTaken") });
        return;
      }
      if (Object.keys(err.fields).length > 0) {
        for (const [field, message] of Object.entries(err.fields)) {
          if (
            field === "firstName" ||
            field === "lastName" ||
            field === "email" ||
            field === "password"
          ) {
            setError(field, { message });
          }
        }
        return;
      }
      setTopError(err.message);
    },
  });

  const { ref: firstNameRhfRef, ...firstNameProps } = register("firstName");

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
      <FieldRow>
        <TextField
          label={t("fields.firstName")}
          autoComplete="given-name"
          placeholder={t("fields.firstNamePlaceholder")}
          error={errors.firstName?.message}
          {...firstNameProps}
          ref={(el) => {
            firstNameRhfRef(el);
            firstNameRef.current = el;
          }}
        />
        <TextField
          label={t("fields.lastName")}
          autoComplete="family-name"
          placeholder={t("fields.lastNamePlaceholder")}
          error={errors.lastName?.message}
          {...register("lastName")}
        />
      </FieldRow>
      <TextField
        label={t("fields.email")}
        type="email"
        autoComplete="email"
        placeholder={t("fields.emailPlaceholder")}
        leftIcon={<Mail strokeWidth={1.75} />}
        error={errors.email?.message}
        {...register("email")}
      />
      <PasswordField
        label={t("fields.password")}
        autoComplete="new-password"
        placeholder={t("fields.newPasswordPlaceholder")}
        hint={t("fields.passwordHint")}
        error={errors.password?.message}
        {...register("password")}
      />
      <Button type="submit" variant="primary" block loading={isSubmitting || mutation.isPending} loadingText={t("auth.creatingAccount")}>
        {t("auth.createAccount")}
      </Button>
      <p className="m-0 font-sans font-medium text-[12px] leading-4 text-ink-muted">
        {t.rich("auth.terms", {
          terms: (chunks) => (
            <a href="#termos" className="text-primary underline underline-offset-4">
              {chunks}
            </a>
          ),
          privacy: (chunks) => (
            <a href="#privacidade" className="text-primary underline underline-offset-4">
              {chunks}
            </a>
          ),
        })}
      </p>
    </Form>
  );
}
