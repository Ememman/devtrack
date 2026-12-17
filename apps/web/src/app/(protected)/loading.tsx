import { LoadingSkeleton } from '@/components/shared/loading-skeleton';

export default function ProtectedRouteLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading page content"
      className="w-full space-y-6"
    >
      <LoadingSkeleton className="h-14 w-2/3" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <LoadingSkeleton className="h-28" />
        <LoadingSkeleton className="h-28" />
        <LoadingSkeleton className="h-28" />
        <LoadingSkeleton className="h-28" />
      </div>
      <LoadingSkeleton className="h-64" />
    </div>
  );
}
