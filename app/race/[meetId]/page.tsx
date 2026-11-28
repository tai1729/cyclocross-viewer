import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RaceViewer } from "@/components/RaceViewer";
import { fetchMeetById } from "@/lib/dataSource";
import { getMeetPageMetadata } from "@/lib/seoMetadata";
import { RaceSkeleton } from "@/components/RaceSkeleton";

interface RacePageProps {
  params: Promise<{ meetId: string }>;
}

export async function generateMetadata({
  params,
}: RacePageProps): Promise<Metadata> {
  const { meetId } = await params;
  const meet = await fetchMeetById(meetId);
  if (!meet) {
    return {
      title: { absolute: "大会が見つかりません | AJOCCラップタイムビューア" },
      robots: { index: false, follow: true },
    };
  }
  return getMeetPageMetadata(meet);
}

export default async function RacePage({ params }: RacePageProps) {
  const { meetId } = await params;
  const meet = await fetchMeetById(meetId);
  if (!meet) notFound();

  return (
    <Suspense
      fallback={<RaceSkeleton />}
    >
      <RaceViewer meet={meet} />
    </Suspense>
  );
}
