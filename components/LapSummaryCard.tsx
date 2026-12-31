import {
  formatGapSec,
  getLapStatistics,
  getMaximumLapLoss,
} from "@/lib/dataTransform";
import { getRaceAnalysisAdjustmentMessage } from "@/lib/supportingPresentation";
import { getPaceStability } from "@/lib/paceStability";
import type { Rider } from "@/lib/types";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface LapSummaryCardProps {
  primaryRider: Rider;
  fixedRiders: Rider[];
  /** 安定度の順位を付ける対象（同じレースの全選手） */
  raceRiders?: readonly Rider[];
  correctedRiderIds?: readonly string[];
}

export function LapSummaryCard({
  primaryRider,
  fixedRiders,
  raceRiders = [],
  correctedRiderIds = [],
}: LapSummaryCardProps) {
  const statistics = getLapStatistics(primaryRider);
  const stability = getPaceStability(primaryRider, raceRiders);
  const maximumLoss =
    fixedRiders.length > 0
      ? getMaximumLapLoss(primaryRider, fixedRiders)
      : null;
  const adjustmentMessage = getRaceAnalysisAdjustmentMessage(
    correctedRiderIds,
    [primaryRider, ...fixedRiders],
  );
  const maximumLossRider = maximumLoss
    ? fixedRiders.find((rider) => rider.riderId === maximumLoss.fixedRiderId)
    : undefined;

  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>
          <h3>ペースの安定度</h3>
        </CardTitle>
        <CardDescription className="min-w-0 break-words">
          {primaryRider.name}の実測ラップ
          {adjustmentMessage ? `。${adjustmentMessage}` : ""}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {statistics.fastestLap === null ||
        statistics.averageLapTimeSec === null ? (
          <p
            role="status"
            className="rounded-md border border-dashed border-border px-3 py-4 text-center text-sm text-muted-foreground"
          >
            有効な実測ラップがありません。
          </p>
        ) : (
          <div className="flex min-w-0 flex-col gap-4">
            {stability ? (
              <>
                <dl className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
                  <SummaryMetric
                    label="ラップのばらつき"
                    value={`${stability.variationPercent.toFixed(1)}%`}
                    detail={
                      stability.rank === null
                        ? undefined
                        : `小さい順に${stability.rank}位 / ${stability.rankedRiders}名`
                    }
                  />
                  <SummaryMetric
                    label="前半から後半"
                    value={formatGapSec(stability.secondHalfChangeSec)}
                    detail={
                      Math.round(stability.secondHalfChangeSec) === 0
                        ? "ほぼ同じ"
                        : stability.secondHalfChangeSec > 0
                          ? "1周あたり遅くなった"
                          : "1周あたり速くなった"
                    }
                  />
                </dl>
                <p className="text-xs text-muted-foreground">
                  1周目を除く実測{stability.lapCount}周から計算しています。ばらつきは小さいほどペースがそろっています。
                </p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                ペースの安定度は、1周目を除く実測ラップが3周以上あると表示します。
              </p>
            )}

            {maximumLoss &&
            maximumLoss.lossSec > 0 &&
            fixedRiders.length > 0 &&
            maximumLossRider ? (
              <dl className="min-w-0 border-t border-border pt-3">
                <dt className="text-xs font-medium tracking-widest text-muted-foreground uppercase">
                  最大損失
                </dt>
                <dd className="mt-1 min-w-0 break-words text-sm text-foreground">
                  <span className="font-medium break-words">
                    {maximumLossRider.name}
                  </span>
                  <span className="text-muted-foreground">・</span>
                  <span>{maximumLoss.lapNumber}周目</span>
                  <span className="text-muted-foreground">
                    ・選択選手のロス{" "}
                  </span>
                  <span className="font-mono font-semibold tabular-nums whitespace-nowrap">
                    {formatGapSec(maximumLoss.lossSec)}
                  </span>
                </dd>
              </dl>
            ) : null}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function SummaryMetric({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail?: string;
}) {
  return (
    <div className="min-w-0 rounded-md bg-muted/50 px-3 py-2.5">
      <dt className="text-xs font-medium tracking-widest text-muted-foreground uppercase">
        {label}
      </dt>
      <dd className="mt-1 flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span className="font-mono text-xl font-semibold tabular-nums whitespace-nowrap text-foreground">
          {value}
        </span>
        {detail ? (
          <span className="text-sm text-muted-foreground">{detail}</span>
        ) : null}
      </dd>
    </div>
  );
}
