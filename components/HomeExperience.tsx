"use client";

import { Suspense } from "react";
import { MeetSelector } from "@/components/MeetSelector";
import { RiderDiscovery } from "@/components/RiderDiscovery";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { useMeetData } from "@/hooks/useMeetData";
import { describeDataLoadError } from "@/lib/dataSource";

export function HomeExperience() {
  const { meets, isLoading, error, siteMetadata, retry } = useMeetData();

  if (isLoading && !error) {
    return (
      <div className="flex flex-col gap-4" role="status">
        <span className="sr-only">大会一覧を読み込み中…</span>
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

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
      fallback={
        <div className="flex flex-col gap-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <RiderDiscovery />
        <MeetSelector meets={meets} siteMetadata={siteMetadata} />
      </div>
    </Suspense>
  );
}
