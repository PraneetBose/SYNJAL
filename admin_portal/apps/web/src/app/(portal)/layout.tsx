"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { ErrorState } from "@/components/ui/states";
import { useAuth } from "@/providers/AuthProvider";

// UX-only gate. The API independently verifies the token on every protected request.
export default function PortalLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { authenticated, loading, denied, profileError, profile } = useAuth();

  useEffect(() => {
    if (loading) return;
    if (!authenticated) router.replace("/login");
    else if (denied) router.replace("/access-denied");
  }, [loading, authenticated, denied, router]);

  if (!loading && authenticated && profileError) {
    return <div className="flex min-h-screen items-center justify-center p-6"><ErrorState message={profileError} onRetry={() => window.location.reload()} /></div>;
  }

  if (loading || !authenticated || !profile) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-muted">Loading…</div>;
  }

  return <AppShell>{children}</AppShell>;
}
