"use client";

import { ChartLine, ClipboardList, ListOrdered } from "lucide-react";
import {
  MOBILE_RACE_TABS,
  mobileRaceTabId,
  mobileRaceTabPanelId,
  type MobileRaceTab,
} from "@/lib/mobileRaceTabs";
import { cn } from "@/lib/utils";

const ICONS = {
  results: ListOrdered,
  graph: ChartLine,
  summary: ClipboardList,
} as const;

interface MobileRaceTabBarProps {
  activeTab: MobileRaceTab;
  onChange: (tab: MobileRaceTab) => void;
}

export function MobileRaceTabBar({ activeTab, onChange }: MobileRaceTabBarProps) {
  return (
    <nav aria-label="表示の切り替え" className="mobile-race-tabbar lg:hidden">
      <div role="tablist" aria-label="レース画面の表示" className="flex h-14">
        {MOBILE_RACE_TABS.map((tab) => {
          const Icon = ICONS[tab.id];
          const selected = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              id={mobileRaceTabId(tab.id)}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={mobileRaceTabPanelId(tab.id)}
              onClick={() => onChange(tab.id)}
              className={cn(
                "relative flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] outline-none transition-colors active:bg-muted focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/50",
                selected ? "font-bold text-flag" : "font-medium text-muted-foreground",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "absolute top-0 h-[3px] w-8 rounded-b-full",
                  selected ? "bg-flag" : "bg-transparent",
                )}
              />
              <Icon aria-hidden="true" className="size-5" />
              {tab.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
