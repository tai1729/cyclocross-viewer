import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { FeedbackEntry } from "@/components/feedback/FeedbackEntry";
import { SiteFooter } from "@/components/SiteFooter";
import { WebAnalytics } from "@/components/WebAnalytics";
import { SITE_ORIGIN, SHARE_IMAGE_PATH } from "@/lib/seoMetadata";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: {
    default: "AJOCC ラップタイムビューア",
    template: "%s | AJOCC ラップタイムビューア",
  },
  description:
    "AJOCC公認シクロクロスの大会・カテゴリー別リザルトを確認し、選手の順位やラップタイムをグラフで比較できます。",
  openGraph: {
    type: "website",
    locale: "ja_JP",
    siteName: "AJOCC ラップタイムビューア",
    images: [{ url: SHARE_IMAGE_PATH, width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image" },
  appleWebApp: { title: "AJOCCラップ" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ja"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <div className="flex min-h-0 flex-1 flex-col">
          <header>
            <FeedbackEntry />
          </header>
          {children}
        </div>
        <SiteFooter />
        {/* 計測の受け口は Vercel 上にしかない */}
        {process.env.VERCEL ? <WebAnalytics /> : null}
      </body>
    </html>
  );
}
