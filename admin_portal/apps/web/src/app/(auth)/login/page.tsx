"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { AuthCard } from "@/components/layout/AuthCard";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { PasswordField } from "@/components/ui/PasswordField";
import { devSignIn } from "@/hooks/useDevSession";
import { DEV_LOGIN } from "@/lib/dev-auth";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/providers/AuthProvider";

const schema = z.object({
  email: z.string().min(1, "Email is required").email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});
type LoginValues = z.infer<typeof schema>;

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { authenticated } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (authenticated) router.replace("/dashboard");
  }, [authenticated, router]);

  async function onSubmit(values: LoginValues) {
    setServerError(null);
    if (DEV_LOGIN) {
      // Dev bypass: fixed local credentials. The API still decides whether to honour the mock identity.
      if (values.email.trim().toLowerCase() !== DEV_LOGIN.email || values.password !== DEV_LOGIN.password) {
        setServerError("Invalid email or password.");
        return;
      }
      devSignIn();
      router.replace("/dashboard");
      return;
    }
    const { error } = await supabase.auth.signInWithPassword(values);
    if (error) {
      setServerError("Invalid email or password.");
      return;
    }
    router.replace("/dashboard");
  }

  return (
    <AuthCard title="Sign in" subtitle="Authority Portal · Lift Irrigation Schemes, Odisha">
      {params.get("reason") === "expired" && (
        <p role="status" className="mb-4 rounded-lg bg-warning-soft px-3 py-2 text-sm text-[#8a5a0b]">
          Your session has expired. Please sign in again.
        </p>
      )}
      {DEV_LOGIN && (
        <div role="note" className="mb-4 rounded-lg bg-warning-soft px-3 py-2 text-xs text-[#8a5a0b]">
          <p className="font-semibold">Development login (mock Super Admin)</p>
          <p>Email: {DEV_LOGIN.email}</p>
          <p>Password: {DEV_LOGIN.password}</p>
        </div>
      )}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Field label="Email" type="email" autoComplete="username" error={errors.email?.message} {...register("email")} />
        <PasswordField label="Password" autoComplete="current-password" error={errors.password?.message} {...register("password")} />
        {serverError && (
          <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{serverError}</p>
        )}
        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting ? "Signing in…" : "Sign in"}
        </Button>
      </form>
      <div className="mt-4 text-sm">
        <Link href="/forgot-password" className="text-brand hover:underline">Forgot password?</Link>
      </div>
      <p className="mt-6 text-xs text-muted">Accounts are created by administrators by invitation only.</p>
    </AuthCard>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
