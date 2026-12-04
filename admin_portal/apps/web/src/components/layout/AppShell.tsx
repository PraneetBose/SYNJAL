"use client";

import { useState } from "react";
import { useSidebarState } from "@/hooks/useSidebarState";
import { MobileNav } from "./MobileNav";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { state: sidebar, update: updateSidebar } = useSidebarState();
  const [mobileOpen, setMobileOpen] = useState(false);
  return (
    <div className="flex min-h-screen">
      <Sidebar state={sidebar} onChange={updateSidebar} />
      <MobileNav open={mobileOpen} onOpenChange={setMobileOpen} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenMenu={() => setMobileOpen(true)} sidebarHidden={sidebar.hidden} onShowSidebar={() => updateSidebar({ hidden: false })} />
        <main id="main" className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
