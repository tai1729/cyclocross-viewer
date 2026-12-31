"use client";

import { useRef, useState } from "react";
import { renderChartPng } from "@/lib/chartImage";
import type { RiderSeriesStyle } from "@/lib/chartSeriesStyles";
import { downloadBlob } from "@/lib/download";
import type { Rider } from "@/lib/types";

interface ChartImageButtonProps {
  title: string;
  metricLabel: string;
  riders: Rider[];
  seriesStyles: Record<string, RiderSeriesStyle>;
}

export function ChartImageButton({ title, metricLabel, riders, seriesStyles }: ChartImageButtonProps) {
  const ref = useRef<HTMLButtonElement | null>(null);
  const [state, setState] = useState<"idle" | "saving" | "error">("idle");

  /** 線を描くアニメーションの途中だと線が切れるため、描き終わりを待つ。 */
  async function waitUntilDrawn(svg: SVGSVGElement): Promise<void> {
    let previous = "";
    for (let count = 0; count < 15 && previous !== svg.innerHTML; count += 1) {
      previous = svg.innerHTML;
      await new Promise((resolve) => window.setTimeout(resolve, 200));
    }
  }

  async function save() {
    const svg = ref.current
      ?.closest("[data-chart-stage]")
      ?.querySelector<SVGSVGElement>("[data-chart-plot] svg.recharts-surface");
    if (!svg) {
      setState("error");
      return;
    }
    setState("saving");
    try {
      await waitUntilDrawn(svg);
      const blob = await renderChartPng(
        svg,
        [title, `${metricLabel}・AJOCC ラップタイムビューア`],
        riders.map((rider) => ({
          label: rider.name,
          color: seriesStyles[rider.riderId].color,
          dash: seriesStyles[rider.riderId].strokeDasharray,
        })),
      );
      downloadBlob(blob, `${title}_${metricLabel}.png`);
      setState("idle");
    } catch {
      setState("error");
    }
  }

  return (
    <span className="flex shrink-0 flex-wrap items-center gap-2 text-xs">
      <span role="status" className="text-muted-foreground">
        {state === "error" ? "画像を保存できませんでした" : ""}
      </span>
      <button
        ref={ref}
        type="button"
        disabled={state === "saving"}
        onClick={() => void save()}
        className="min-h-11 rounded-sm text-foreground underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 lg:min-h-8 pointer-coarse:lg:min-h-11"
      >
        {state === "saving" ? "保存中…" : "画像で保存"}
      </button>
    </span>
  );
}
