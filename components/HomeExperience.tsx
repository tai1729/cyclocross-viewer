"use client";

import { Suspense, useState } from "react";
import { FavoriteRiderList } from "@/components/FavoriteRiderList";
import { MeetSelector } from "@/components/MeetSelector";
import { RiderDiscovery } from "@/components/RiderDiscovery";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { useMeetData } from "@/hooks/useMeetData";
import { describeDataLoadError } from "@/lib/dataSource";

function HomeSkeleton() {
  return (
    <div
      role="status"
      className="flex flex-col gap-3 lg:grid lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start lg:gap-4"
    >
      <span className="sr-only">大会一覧を読み込み中…</span>
      <div className="flex flex-col gap-3">
        <div className="flex gap-2 lg:flex-col">
          <Skeleton className="h-11 w-28 rounded-full motion-reduce:animate-none lg:h-28 lg:w-full lg:rounded-xl" />
          <Skeleton className="h-11 w-36 rounded-full motion-reduce:animate-none lg:h-32 lg:w-full lg:rounded-xl" />
        </div>
        <Skeleton className="h-11 w-full rounded-xl motion-reduce:animate-none lg:hidden" />
      </div>
      <div className="flex flex-col gap-px overflow-hidden rounded-xl border border-paper-line bg-card">
        {Array.from({ length: 8 }, (_, index) => (
          <Skeleton
            key={index}
            className="h-14 w-full rounded-none motion-reduce:animate-none"
          />
        ))}
      </div>
    </div>
  );
}

export function HomeExperience() {
  const [resultsSlot, setResultsSlot] = useState<HTMLElement | null>(null);
  const { meets, isLoading, error, siteMetadata, retry } = useMeetData();

  if (isLoading && !error) return <HomeSkeleton />;

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertTitle>大会一覧を取得できませんでした</AlertTitle>
        <AlertDescription className="flex flex-col items-start gap-3">
          <span>{describeDataLoadError(error, "大会一覧")}</span>
          <Button
            type="button"
            onClick={retry}
            disabled={isLoading}
            className="min-h-11"
          >
            {isLoading ? "再試行中…" : "再試行"}
          </Button>
          <span className="sr-only" aria-live="polite">
            {isLoading ? "大会一覧を再取得しています" : ""}
          </span>
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Suspense
      fallback={<HomeSkeleton />}
    >
      <MeetSelector
        meets={meets}
        siteMetadata={siteMetadata}
        sidePanel={
          <>
            <FavoriteRiderList />
            <RiderDiscovery resultsSlot={resultsSlot} />
          </>
        }
        resultsSlotRef={setResultsSlot}
      />
    </Suspense>
  );
}
