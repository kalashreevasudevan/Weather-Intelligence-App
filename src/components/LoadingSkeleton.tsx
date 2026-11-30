export function LoadingSkeleton() {
  return (
    <div className="space-y-6 animate-pulse" aria-label="Loading weather forecast">
      {/* Current Weather Hero Skeleton */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-3">
            <div className="h-4 w-56 bg-slate-200 rounded" />
            <div className="h-9 w-72 bg-slate-200 rounded" />
            <div className="h-14 w-44 bg-slate-200 rounded" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 lg:w-[540px]">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-16 bg-slate-100 rounded-lg border border-slate-200/70" />
            ))}
          </div>
        </div>
      </div>

      {/* Planning Recommendations Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-40 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="h-4 w-36 bg-slate-200 rounded" />
            <div className="h-5 w-48 bg-slate-200 rounded" />
            <div className="h-10 w-full bg-slate-100 rounded" />
          </div>
        ))}
      </div>

      {/* Temperature Chart Skeleton */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="h-5 w-44 bg-slate-200 rounded" />
          <div className="h-8 w-52 bg-slate-100 rounded-lg" />
        </div>
        <div className="h-56 w-full bg-slate-100 rounded-lg" />
      </div>

      {/* 7-Day Forecast Cards Skeleton */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="h-5 w-40 bg-slate-200 rounded" />
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-40 bg-slate-100 rounded-xl border border-slate-200/70" />
          ))}
        </div>
      </div>
    </div>
  );
}
