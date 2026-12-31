"use client";

import type { ComparisonMode } from "@/hooks/useComparisonRiders";
import type { Rider } from "@/lib/types";
import { RiderSelector } from "@/components/RiderSelector";
import {
  getAnalysisComparisonIdentityLabel,
  getAnalysisComparisonLabel,
} from "@/components/AnalysisContextBar";

interface AnalysisControlDeckProps {
  riders: Rider[];
  categoryName: string;
  selectedRiderId: string | null;
  comparisonRiders: Rider[];
  comparisonMode: ComparisonMode;
  isDesktop: boolean;
  onSelectRider: (riderId: string) => void;
  onRequestRiderChange?: () => void;
}

export function AnalysisControlDeck({
  riders,
  categoryName,
  selectedRiderId,
  comparisonRiders,
  comparisonMode,
  isDesktop,
  onSelectRider,
  onRequestRiderChange,
}: AnalysisControlDeckProps) {
  const selectedRider = riders.find((rider) => rider.riderId === selectedRiderId);
  const comparisonNames = comparisonRiders
    .filter((rider) => rider.riderId !== selectedRiderId)
    .map((rider) => rider.name);
  const comparisonIdentity = selectedRider
    ? getAnalysisComparisonIdentityLabel(
        selectedRider.name,
        comparisonNames,
        getAnalysisComparisonLabel(comparisonMode),
      )
    : "比較対象を選択してください";

  return (
    <div
      data-analysis-control-deck
      className="max-[359px]:p-1 min-w-0 rounded-lg border border-border bg-card/70 p-2 sm:p-2.5"
    >
      {/* 選手名と人数はすぐ下に出ているため、読み上げにだけ残す */}
      <p data-analysis-identity className="sr-only">{comparisonIdentity}</p>

      <div className="grid min-w-0 gap-2 max-[359px]:gap-1">
        <div className="min-w-0">
          <RiderSelector
            riders={riders}
            categoryName={categoryName}
            selectedRiderId={selectedRiderId}
            onSelect={onSelectRider}
            presentation={isDesktop ? "inline" : "mobile-link"}
            onRequestChange={onRequestRiderChange}
          />
        </div>

      </div>
    </div>
  );
}
