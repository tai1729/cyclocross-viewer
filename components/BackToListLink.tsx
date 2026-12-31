import Link from "next/link";

export function BackToListLink() {
  return (
    <Link
      href="/"
      className="inline-flex min-h-11 items-center self-start rounded-sm text-sm text-flag underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      ← 大会一覧
    </Link>
  );
}
