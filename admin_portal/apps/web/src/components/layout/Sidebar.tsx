"use client";

import { EyeOff, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useRef, useState } from "react";
import { SIDEBAR_DEFAULT, SIDEBAR_ICON_WIDTH, SIDEBAR_MAX, SIDEBAR_MIN, type SidebarState } from "@/hooks/useSidebarState";
import { cn } from "@/lib/cn";
import { NavList } from "./NavList";

interface SidebarProps {
  state: SidebarState;
  onChange: (patch: Partial<SidebarState>) => void;
}

export function Sidebar({ state, onChange }: SidebarProps) {
  const { collapsed, hidden, width } = state;
  // While dragging, follow the pointer locally and persist once on release.
  const [dragWidth, setDragWidth] = useState<number | null>(null);
  const startRef = useRef({ x: 0, width: 0 });

  if (hidden) return null;

  const current = collapsed ? SIDEBAR_ICON_WIDTH : (dragWidth ?? width);
  const clampW = (n: number) => Math.min(SIDEBAR_MAX, Math.max(SIDEBAR_MIN, n));

  return (
    <aside
      style={{ width: current }}
      className={cn("relative hidden shrink-0 flex-col bg-forest text-white md:flex", dragWidth === null && "transition-[width]")}
    >
      <div className={cn("flex h-16 items-center px-6 text-xl font-bold tracking-wide", collapsed && "justify-center px-0")}>
        {collapsed ? "S" : "SYNJAL"}
      </div>
      <NavList collapsed={collapsed} />
      <div className={cn("m-3 flex gap-1", collapsed && "flex-col")}>
        <button
          onClick={() => onChange({ collapsed: !collapsed })}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar to icons"}
          aria-expanded={!collapsed}
          className="flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm text-mint transition hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-mint"
        >
          {collapsed ? <PanelLeftOpen size={18} aria-hidden /> : <><PanelLeftClose size={18} aria-hidden /> Collapse</>}
        </button>
        <button
          onClick={() => onChange({ hidden: true })}
          aria-label="Hide sidebar"
          title="Hide sidebar"
          className="flex items-center justify-center rounded-lg px-3 py-2 text-mint transition hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-mint"
        >
          <EyeOff size={18} aria-hidden />
        </button>
      </div>

      {!collapsed && (
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize sidebar"
          aria-valuemin={SIDEBAR_MIN}
          aria-valuemax={SIDEBAR_MAX}
          aria-valuenow={current}
          tabIndex={0}
          title="Drag to resize, double-click to reset"
          className="absolute inset-y-0 -right-1 z-10 w-2 cursor-col-resize touch-none transition-colors hover:bg-brand/60 focus:outline-none focus-visible:bg-brand"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            startRef.current = { x: e.clientX, width };
            setDragWidth(width);
          }}
          onPointerMove={(e) => {
            if (dragWidth === null) return;
            setDragWidth(clampW(startRef.current.width + e.clientX - startRef.current.x));
          }}
          onPointerUp={() => {
            if (dragWidth !== null) onChange({ width: dragWidth });
            setDragWidth(null);
          }}
          onPointerCancel={() => setDragWidth(null)}
          onDoubleClick={() => onChange({ width: SIDEBAR_DEFAULT })}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") onChange({ width: width - 16 });
            else if (e.key === "ArrowRight") onChange({ width: width + 16 });
            else return;
            e.preventDefault();
          }}
        />
      )}
    </aside>
  );
}
