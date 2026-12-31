import Link from "next/link";

const LINK = "inline-flex min-h-11 items-center rounded-sm underline underline-offset-4 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50";

export function SiteFooter() {
  return (
    <footer data-site-footer className="mt-6 border-t border-paper-line px-4 py-3 text-xs text-muted-foreground sm:px-6">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-x-5">
        <Link href="/help" className={LINK}>使い方と用語</Link>
        <Link href="/about" className={LINK}>このサイトについて</Link>
        <a href="/feed.xml" className={LINK}>新着大会のお知らせ（RSS）</a>
        <span>個人が運営する非公式のサイトです。データの出典: AJOCC公式リザルト</span>
      </div>
    </footer>
  );
}
