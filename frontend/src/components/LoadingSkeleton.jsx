/**
 * LoadingSkeleton — Theme-aware skeleton loaders.
 */

export function SkeletonLine({ width = '100%', height = '14px', className = '' }) {
  return <div className={`shimmer ${className}`} style={{ width, height, minHeight: height }} />;
}

export function SkeletonTable({ rows = 3, cols = 4 }) {
  return (
    <div className="space-y-3 p-1">
      <div className="flex gap-4">
        {Array.from({ length: cols }).map((_, i) => (
          <SkeletonLine key={`h-${i}`} width={`${100 / cols}%`} height="16px" />
        ))}
      </div>
      <div className="h-px bg-border w-full" />
      {Array.from({ length: rows }).map((_, ri) => (
        <div key={`r-${ri}`} className="flex gap-4">
          {Array.from({ length: cols }).map((_, ci) => (
            <SkeletonLine key={`c-${ri}-${ci}`} width={`${100 / cols}%`} height="12px" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="card space-y-5 max-w-3xl mx-auto w-full">
      <div className="flex items-start gap-3">
        <SkeletonLine width="28px" height="28px" className="!rounded-lg shrink-0" />
        <div className="flex-1 space-y-2 pt-1">
          <SkeletonLine width="65%" height="14px" />
          <SkeletonLine width="40%" height="14px" />
        </div>
      </div>
      <div className="space-y-2.5 pl-10">
        <SkeletonLine width="100%" height="12px" />
        <SkeletonLine width="90%" height="12px" />
        <SkeletonLine width="75%" height="12px" />
      </div>
      <div className="pl-10 pt-1">
        <SkeletonLine width="100%" height="80px" className="!rounded-lg" />
      </div>
    </div>
  );
}
