"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { ComparisonMode } from "@/hooks/useComparisonRiders";
import type { Rider } from "@/lib/types";
import { ComparisonAdjuster } from "@/components/ComparisonAdjuster";
import { ComparisonRiderPicker } from "@/components/ComparisonRiderPicker";
import { getAnalysisComparisonLabel } from "@/components/AnalysisContextBar";

interface DesktopComparisonMenuProps {
  mode: ComparisonMode;
  displayedCount: number;
  totalRiderCount: number;
  pinnedCount: number;
  riders: Rider[];
  primaryRiderId: string | null;
  pinnedRiderIds: readonly string[];
  closeKey: string;
  onChange: (mode: ComparisonMode) => void;
  onAdd: (riderId: string) => void;
  onRemove: (riderId: string) => void;
}

export function DesktopComparisonMenu({
  mode,
  displayedCount,
  totalRiderCount,
  pinnedCount,
  riders,
  primaryRiderId,
  pinnedRiderIds,
  closeKey,
  onChange,
  onAdd,
  onRemove,
}: DesktopComparisonMenuProps) {
  const [open, setOpen] = useState(false);
  const [openedFor, setOpenedFor] = useState(closeKey);
  const detailsRef = useRef<HTMLDetailsElement | null>(null);
  const summaryRef = useRef<HTMLElement | null>(null);
  const isOpen = open && openedFor === closeKey;

  useEffect(() => {
    if (!isOpen) return;
    function handlePointerDown(event: PointerEvent) {
      const details = detailsRef.current;
      if (details && !details.contains(event.target as Node)) {
        details.open = false;
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [isOpen]);

  return (
    <details
      ref={detailsRef}
      data-desktop-comparison-menu
      open={isOpen}
      onToggle={(event) => {
        setOpen(event.currentTarget.open);
        setOpenedFor(closeKey);
      }}
      onKeyDown={(event) => {
        const details = detailsRef.current;
        if (event.key === "Escape" && details?.open) {
          event.preventDefault();
          details.open = false;
          setOpen(false);
          summaryRef.current?.focus({ preventScroll: true });
        }
      }}
      className="relative shrink-0"
    >
      <summary
        ref={summaryRef}
        className="flex min-h-8 cursor-pointer list-none items-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-xs outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden"
      >
        <span className="text-muted-foreground">比較範囲</span>
        <span className="font-semibold text-foreground">
          {getAnalysisComparisonLabel(mode)}・現在{displayedCount}名
        </span>
        <ChevronDown aria-hidden="true" className="size-3.5" />
      </summary>
      <div className="absolute right-0 z-10 mt-1 flex max-h-[min(32rem,calc(100dvh-var(--race-header-height,0px)-6rem))] w-[22rem] flex-col gap-3 overflow-y-auto overscroll-contain rounded-lg border border-border bg-card p-3 shadow-lg">
        <ComparisonAdjuster
          mode={mode}
          displayedCount={displayedCount}
          totalRiderCount={totalRiderCount}
          pinnedCount={pinnedCount}
          onChange={onChange}
        />
        {mode === "pinned" ? (
          <ComparisonRiderPicker
            riders={riders}
            primaryRiderId={primaryRiderId}
            pinnedRiderIds={pinnedRiderIds}
            onAdd={onAdd}
            onRemove={onRemove}
          />
        ) : null}
      </div>
    </details>
  );
}
