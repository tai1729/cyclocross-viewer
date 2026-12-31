import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";
import { RaceViewer } from "@/components/RaceViewer";
import { fetchMeets } from "@/lib/dataSource";
import { getMeetNeighbors } from "@/lib/meetNeighbors";
import { getMeetJsonLd, getMeetPageMetadata, serializeJsonLd } from "@/lib/seoMetadata";
import { getSharedView } from "@/lib/sharedRider";
import { RaceSkeleton } from "@/components/RaceSkeleton";

const getMeets = cache(() => fetchMeets());

interface RacePageProps {
  params: Promise<{ meetId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({
  params,
  searchParams,
}: RacePageProps): Promise<Metadata> {
  const { meetId } = await params;
  const meet = (await getMeets()).find((entry) => entry.meetId === meetId);
  if (!meet) {
    return {
      title: { absolute: "大会が見つかりません | AJOCC ラップビューア" },
      robots: { index: false, follow: true },
    };
  }
  const query = await searchParams;
  const category = typeof query.category === "string" ? query.category : undefined;
  const rider = typeof query.rider === "string" ? query.rider : undefined;
  const view = await getSharedView(meet, category ?? null, rider ?? null);
  return getMeetPageMetadata(meet, view, { category, rider });
}

export default async function RacePage({ params }: RacePageProps) {
  const { meetId } = await params;
  const meets = await getMeets();
  const meet = meets.find((entry) => entry.meetId === meetId);
  if (!meet) notFound();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(getMeetJsonLd(meet)) }}
      />
      <Suspense fallback={<RaceSkeleton />}>
        <RaceViewer key={meet.meetId} meet={meet} neighbors={getMeetNeighbors(meets, meet)} />
      </Suspense>
    </>
  );
}
