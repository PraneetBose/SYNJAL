"use client";

import * as Popover from "@radix-ui/react-popover";
import { LogOut, UserCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { devSignOut } from "@/hooks/useDevSession";
import { DEV_AUTH_BYPASS } from "@/lib/dev-auth";
import { roleLabel } from "@/lib/permissions";
import { useAuth } from "@/providers/AuthProvider";

// Shows only what the verified session provides. Role and name will come from the API's /auth/me once it exists.
export function UserMenu() {
  const router = useRouter();
  const { session, profile } = useAuth();

  async function signOut() {
    if (DEV_AUTH_BYPASS) devSignOut();
    else await supabase.auth.signOut();
    router.replace("/login");
  }

  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label="Account menu"
        className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-ink hover:bg-mint focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      >
        <UserCircle size={22} className="text-forest" aria-hidden />
        <span className="hidden text-left sm:block">
          <span className="block max-w-[12rem] truncate leading-tight">{profile?.fullName ?? session?.user.email ?? profile?.email}</span>
          {profile && <span className="block text-xs text-muted">{roleLabel(profile.role)}</span>}
        </span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="end" sideOffset={8} className="z-50 w-64 rounded-xl border border-line bg-white p-2 shadow-md focus:outline-none">
          <div className="px-3 py-2">
            <p className="text-xs text-muted">Signed in as</p>
            <p className="truncate text-sm font-medium text-ink">{session?.user.email ?? profile?.email}</p>
            {DEV_AUTH_BYPASS && <p className="text-xs text-warning">Development bypass: not a real session</p>}
          </div>
          <button onClick={signOut} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-ink hover:bg-mint">
            <LogOut size={16} aria-hidden /> Sign out
          </button>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
