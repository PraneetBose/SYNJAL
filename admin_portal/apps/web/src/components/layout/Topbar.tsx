"use client";

import { Menu, PanelLeftOpen } from "lucide-react";
import { Breadcrumbs } from "./Breadcrumbs";
import { UserMenu } from "./UserMenu";

interface TopbarProps {
  onOpenMenu: () => void;
  sidebarHidden: boolean;
  onShowSidebar: () => void;
}

export function Topbar({ onOpenMenu, sidebarHidden, onShowSidebar }: TopbarProps) {
  return (
    <header className="flex h-16 items-center justify-between gap-3 border-b border-line bg-white px-4 md:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button onClick={onOpenMenu} aria-label="Open menu" className="rounded-md p-2 text-forest hover:bg-mint md:hidden">
          <Menu size={20} aria-hidden />
        </button>
        {sidebarHidden && (
          <button onClick={onShowSidebar} aria-label="Show sidebar" title="Show sidebar" className="hidden rounded-md p-2 text-forest hover:bg-mint md:block">
            <PanelLeftOpen size={20} aria-hidden />
          </button>
        )}
        <Breadcrumbs />
      </div>
      <UserMenu />
    </header>
  );
}
