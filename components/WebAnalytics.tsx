"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { getAnalyticsPath, redactAnalyticsUrl } from "@/lib/webAnalytics";

const SCRIPT_SRC = "/_vercel/insights/script.js";

interface AnalyticsEvent {
  type: string;
  url: string;
}

declare global {
  interface Window {
    va?: (...params: unknown[]) => void;
    vaq?: unknown[][];
  }
}

function startAnalytics(): void {
  if (window.va) return;
  window.va = (...params) => {
    (window.vaq = window.vaq ?? []).push(params);
  };
  window.va("beforeSend", (event: AnalyticsEvent) => {
    const url = redactAnalyticsUrl(event.url);
    return url ? { ...event, url } : null;
  });
  const script = document.createElement("script");
  script.src = SCRIPT_SRC;
  script.defer = true;
  // 自動計測は元の URL をそのまま使うため止め、下の effect から送る
  script.dataset.disableAutoTrack = "1";
  document.head.appendChild(script);
}

/** Vercel Web Analytics（Cookie を使わないアクセス数の計測）。ページが変わるたびに 1 回だけ送る。 */
export function WebAnalytics() {
  const pathname = usePathname();
  useEffect(() => {
    startAnalytics();
    const path = getAnalyticsPath(pathname);
    window.va?.("pageview", { route: path, path });
  }, [pathname]);
  return null;
}
