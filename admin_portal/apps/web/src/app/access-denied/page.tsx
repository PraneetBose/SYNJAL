"use client";

import { ShieldX } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { supabase } from "@/lib/supabase";

export default function AccessDeniedPage() {
  const router = useRouter();
  return (
    <main className="flex min-h-screen items-center justify-center bg-surface px-4">
      <div className="max-w-md text-center">
        <ShieldX size={36} className="mx-auto text-danger" aria-hidden />
        <h1 className="mt-4 text-2xl font-bold text-navy">Access denied</h1>
        <p className="mt-2 text-sm text-muted">
          Your account is not authorised to use the authority portal, or it has been deactivated. Contact your administrator.
        </p>
        <Button
          variant="secondary"
          className="mt-6"
          onClick={async () => {
            await supabase.auth.signOut();
            router.replace("/login");
          }}
        >
          Sign out
        </Button>
      </div>
    </main>
  );
}
