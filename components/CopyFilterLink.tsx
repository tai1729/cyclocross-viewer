"use client";

import { useState } from "react";
import { serializeHomeUrlState } from "@/lib/urlState";

/** 絞り込みのリンクは、押したときだけ作る（アドレスバーは変えない）。 */
export function CopyFilterLink({ season, series }: { season: string; series: string }) {
  const [message, setMessage] = useState("");
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2">
      <button
        type="button"
        onClick={async () => {
          const url = `${window.location.origin}/?${serializeHomeUrlState({ season, series, unknownParams: [] })}`;
          try {
            await navigator.clipboard.writeText(url);
            setMessage("コピーしました");
          } catch {
            setMessage(`コピーできませんでした: ${url}`);
          }
        }}
        className="min-h-11 rounded-sm text-xs text-flag underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        この条件のリンクをコピー
      </button>
      <span role="status" className="text-xs break-all">{message}</span>
    </span>
  );
}
