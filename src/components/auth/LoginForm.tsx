"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Mail } from "lucide-react";
import { PasswordField, TextField, Form } from "@/components/ui/TextField";
import { Checkbox } from "@/components/ui/Checkbox";
import { Button } from "@/components/ui/Button";
import { api } from "@/lib/api/client";
import { isApiError } from "@/lib/api/base";
import { loginSchema, type LoginValues } from "./schemas";
import { safeNext } from "./safeNext";

export function LoginForm({ focusOnMount }: { focusOnMount?: boolean }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useSearchParams();
  const emailRef = useRef<HTMLInputElement>(null);
  const [topError, setTopError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    mode: "onBlur",
    defaultValues: { email: "", password: "", rememberMe: true },
  });

  useEffect(() => {
    if (focusOnMount) emailRef.current?.focus({ preventScroll: true });
  }, [focusOnMount]);

  const mutation = useMutation({
    mutationFn: async (values: LoginValues) => {
      const { data } = await api.POST("/v1/auth/login", { body: values });
      return data;
    },
    onSuccess: async (data) => {
      await queryClient.invalidateQueries({ queryKey: ["me"] });
      if (data) queryClient.setQueryData(["me"], data);
      router.replace(safeNext(params?.get("next")));
    },
    onError: (err) => {
      if (!isApiError(err)) {
        setTopError("Não foi possível conectar. Tente de novo.");
        return;
      }
      if (err.status === 401) {
        setTopError("Email ou senha não conferem.");
        return;
      }
      if (Object.keys(err.fields).length > 0) {
        for (const [field, message] of Object.entries(err.fields)) {
          if (field === "email" || field === "password") {
            setError(field, { message });
          }
        }
        return;
      }
      setTopError(err.message);
    },
  });

  const { ref: emailRhfRef, ...emailProps } = register("email");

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
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="voce@faculdade.edu.br"
        leftIcon={<Mail strokeWidth={1.75} />}
        error={errors.email?.message}
        {...emailProps}
        ref={(el) => {
          emailRhfRef(el);
          emailRef.current = el;
        }}
      />
      {/* Depois do campo, na ordem do Tab: Senha → Manter conectado → Esqueci minha senha → Entrar. */}
      <div className="grid gap-1">
        <PasswordField
          label="Senha"
          autoComplete="current-password"
          placeholder="Sua senha"
          error={errors.password?.message}
          {...register("password")}
        />
        <div className="flex flex-wrap items-center justify-between gap-x-4 -mb-2">
          {/* defaultChecked: o HTML do servidor já vem marcado, sem piscar até o JS carregar. */}
          <Checkbox label="Manter conectado" defaultChecked {...register("rememberMe")} />
          <Link
            href="/redefinir-senha"
            className="font-sans font-medium text-[13px] leading-[18px] text-primary underline underline-offset-4 hover:text-primary-hover"
          >
            Esqueci minha senha
          </Link>
        </div>
      </div>
      <Button type="submit" variant="primary" block loading={isSubmitting || mutation.isPending} loadingText="Entrando…">
        Entrar
      </Button>
    </Form>
  );
}
