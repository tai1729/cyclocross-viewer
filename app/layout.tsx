import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { FeedbackEntry } from "@/components/feedback/FeedbackEntry";
import { SiteFooter } from "@/components/SiteFooter";
import { WebAnalytics } from "@/components/WebAnalytics";
import { SITE_NAME, SITE_OPEN_GRAPH, SITE_ORIGIN } from "@/lib/seoMetadata";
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
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "AJOCC公認シクロクロスの大会・カテゴリー別リザルトを確認し、選手の順位やラップタイムをグラフで比較できます。",
  openGraph: SITE_OPEN_GRAPH,
  twitter: { card: "summary_large_image" },
  // Google Search Console の所有権の確認。消すと確認が外れる
  verification: { google: "ZerI0hUUHF1m2KYGGXSMSMzwUz5uI5VTCu83l4ZTQw0" },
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
