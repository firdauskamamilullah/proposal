export default function LoadingDashboard() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Memuat dashboard">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="h-7 w-56 animate-pulse rounded-md bg-muted" />
          <div className="h-4 w-44 animate-pulse rounded-md bg-muted" />
        </div>
        <div className="h-11 w-36 animate-pulse rounded-lg bg-muted" />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>

      <div className="h-72 animate-pulse rounded-xl bg-muted" />
    </div>
  );
}
