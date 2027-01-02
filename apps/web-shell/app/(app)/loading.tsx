import { Card, Skeleton } from '@mini-erp/ui';

// same grid as the dashboard, so the page doesn't jump when the numbers arrive
export default function DashboardLoading() {
  return (
    <div role="status" aria-label="Loading the dashboard" className="space-y-6">
      <div className="grid gap-px overflow-hidden rounded-card border border-gray-200 bg-gray-200 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="bg-white px-5 py-4">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="mt-3 h-7 w-40" />
            <Skeleton className="mt-2 h-3 w-24" />
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="mt-2 h-4 w-52" />
          <div className="mt-8 flex h-56 items-end gap-[6%] pl-16">
            {[45, 12, 38, 31, 82, 40].map((height, i) => (
              <Skeleton
                key={i}
                className="flex-1 rounded-b-none"
                style={{ height: `${height}%` }}
              />
            ))}
          </div>
        </Card>
        <Card className="space-y-6 p-5">
          <Skeleton className="h-5 w-36" />
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i}>
              <Skeleton className="h-4 w-full" />
              <Skeleton className="mt-2 h-1.5 w-full" />
            </div>
          ))}
        </Card>
      </div>

      <Card className="space-y-4 p-5">
        <Skeleton className="h-5 w-36" />
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-5 w-full" />
        ))}
      </Card>
    </div>
  );
}
