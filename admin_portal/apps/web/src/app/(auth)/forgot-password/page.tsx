"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { AuthCard } from "@/components/layout/AuthCard";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { supabase } from "@/lib/supabase";

const schema = z.object({ email: z.string().min(1, "Email is required").email("Enter a valid email address") });
type Values = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  async function onSubmit({ email }: Values) {
    // The outcome is never revealed, so the form cannot be used to discover which emails have accounts.
    await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
    setSent(true);
  }

  return (
    <AuthCard title="Reset password" subtitle="Enter your official email address.">
      {sent ? (
        <p role="status" className="rounded-lg bg-success-soft px-3 py-2 text-sm text-success">
          If an account exists for that address, a password reset link has been sent.
        </p>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <Field label="Email" type="email" autoComplete="username" error={errors.email?.message} {...register("email")} />
          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting ? "Sending…" : "Send reset link"}
          </Button>
        </form>
      )}
      <p className="mt-4 text-sm"><Link href="/login" className="text-brand hover:underline">Back to sign in</Link></p>
    </AuthCard>
  );
}
