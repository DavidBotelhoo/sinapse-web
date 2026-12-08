import { z } from "zod";
import type { Messages } from "@/i18n/messages";

/** O t("validation") do next-intl: as mensagens dos formulários vêm no idioma da tela. */
export type ValidationT = (key: keyof Messages["validation"], values?: Record<string, string | number>) => string;

export function loginSchema(t: ValidationT) {
  return z.object({
    email: z.string().trim().min(1, t("emailRequired")).email(t("emailInvalid")),
    password: z.string().min(1, t("passwordRequired")),
    rememberMe: z.boolean(),
  });
}

export type LoginValues = z.infer<ReturnType<typeof loginSchema>>;

export function registerSchema(t: ValidationT) {
  return z.object({
    firstName: z.string().trim().min(1, t("firstNameRequired")).max(80),
    lastName: z.string().trim().min(1, t("lastNameRequired")).max(120),
    email: z.string().trim().min(1, t("emailRequired")).email(t("emailInvalid")).max(254),
    password: z.string().min(8, t("passwordMin")).max(100, t("passwordMax")),
  });
}

export type RegisterValues = z.infer<ReturnType<typeof registerSchema>>;

export function forgotSchema(t: ValidationT) {
  return z.object({
    email: z.string().trim().min(1, t("emailRequired")).email(t("emailInvalid")),
  });
}

export type ForgotValues = z.infer<ReturnType<typeof forgotSchema>>;

export function resetSchema(t: ValidationT) {
  return z
    .object({
      password: z.string().min(8, t("passwordMin")).max(100, t("passwordMax")),
      confirm: z.string().min(1, t("confirmRequired")),
    })
    .refine((v) => v.password === v.confirm, {
      path: ["confirm"],
      message: t("passwordsDiffer"),
    });
}

export type ResetValues = z.infer<ReturnType<typeof resetSchema>>;
