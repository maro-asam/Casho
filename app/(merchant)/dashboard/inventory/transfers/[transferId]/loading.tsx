import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="space-y-2 pt-2">
        <Skeleton className="h-6 w-24 rounded-full" />
        <Skeleton className="h-9 w-56 rounded-lg" />
        <Skeleton className="h-4 w-72 rounded-md" />
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Skeleton className="h-44 rounded-[22px] bg-card" />
          <Skeleton className="h-72 rounded-[22px] bg-card" />
        </div>
        <div className="space-y-5">
          <Skeleton className="h-56 rounded-[22px] bg-card" />
          <Skeleton className="h-48 rounded-[22px] bg-card" />
        </div>
      </div>
    </div>
  );
}
