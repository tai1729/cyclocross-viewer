import type { Metadata } from "next";
import { BackToListLink } from "@/components/BackToListLink";
import { RiderProfile } from "@/components/RiderProfile";

// 氏名の検索で個人のページが出ないよう、検索エンジンには載せない。
export const metadata: Metadata = {
  title: "選手の成績",
  robots: { index: false, follow: true },
};

export default async function RiderPage({ params }: { params: Promise<{ riderId: string }> }) {
  const { riderId } = await params;
  let decoded = riderId;
  try {
    decoded = decodeURIComponent(riderId);
  } catch {
    // 復号できないコードは、そのまま「見つからない」として扱う。
  }
  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-4 px-4 py-3 sm:px-6">
      <BackToListLink />
      <RiderProfile riderId={decoded} />
    </main>
  );
}
