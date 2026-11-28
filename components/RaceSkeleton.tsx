import { Skeleton } from "@/components/ui/skeleton";

const PULSE = "motion-reduce:animate-none";

function HeadlineSkeleton() {
  return (
    <div className="flex flex-col gap-2">
      <Skeleton className={`h-[68px] w-full rounded-xl ${PULSE}`} />
      <div className="grid grid-cols-3 gap-1.5">
        <Skeleton className={`h-[62px] rounded-lg ${PULSE}`} />
        <Skeleton className={`h-[62px] rounded-lg ${PULSE}`} />
        <Skeleton className={`h-[62px] rounded-lg ${PULSE}`} />
      </div>
    </div>
  );
}

export function RaceSkeleton() {
  return (
    <div
      role="status"
      className="mx-auto flex w-full max-w-[1920px] flex-col gap-3 px-4 py-2 sm:px-6 sm:py-3 xl:px-8 2xl:px-12"
    >
      <span className="sr-only">リザルトを読み込み中…</span>
      <Skeleton className={`h-11 w-full ${PULSE}`} />
      <Skeleton className={`h-6 w-2/3 ${PULSE}`} />
      <div className="flex flex-col gap-3 lg:hidden">
        <HeadlineSkeleton />
        <Skeleton className={`h-24 w-full rounded-lg ${PULSE}`} />
        <Skeleton className={`h-72 w-full rounded-xl ${PULSE}`} />
      </div>
      <div className="hidden items-start gap-4 lg:grid lg:grid-cols-[340px_minmax(0,1fr)] xl:grid-cols-[400px_minmax(0,1fr)] 2xl:grid-cols-[420px_minmax(0,1fr)]">
        <div className="flex flex-col gap-2 rounded-xl border border-paper-line bg-card p-3">
          {Array.from({ length: 8 }, (_, index) => (
            <Skeleton key={index} className={`h-9 w-full ${PULSE}`} />
          ))}
        </div>
        <div className="flex flex-col gap-3">
          <HeadlineSkeleton />
          <Skeleton className={`h-16 w-full rounded-lg ${PULSE}`} />
          <Skeleton className={`h-96 w-full rounded-xl ${PULSE}`} />
        </div>
      </div>
    </div>
  );
}
