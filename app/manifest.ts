import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AJOCC ラップタイムビューア",
    short_name: "AJOCCラップ",
    description: "シクロクロスの大会結果とラップタイムをグラフで比較できます。",
    lang: "ja",
    start_url: "/",
    display: "minimal-ui",
    background_color: "#f7f5ef",
    theme_color: "#f7f5ef",
    icons: [
      { src: "/icons/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
