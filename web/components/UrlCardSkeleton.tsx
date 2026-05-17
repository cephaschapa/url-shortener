export function UrlCardSkeleton() {
  return (
    <div className="flex flex-col bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden h-full animate-pulse">
      <div className="h-1 w-full bg-zinc-200 dark:bg-zinc-800" />
      <div className="flex flex-col flex-1 p-4 gap-3">
        <div className="flex gap-2">
          <SkeletonBlock className="h-5 w-16" />
          <SkeletonBlock className="h-5 w-24" />
        </div>
        <SkeletonBlock className="h-4 w-full" />
        <SkeletonBlock className="h-4 w-3/4" />
        <div className="flex-1" />
        <div className="flex justify-between pt-3 border-t border-zinc-100 dark:border-zinc-800/60">
          <SkeletonBlock className="h-4 w-20" />
          <SkeletonBlock className="h-8 w-24 rounded-lg" />
        </div>
      </div>
    </div>
  );
}

function SkeletonBlock({ className }: { className: string }) {
  return (
    <div
      className={`rounded-md bg-zinc-100 dark:bg-zinc-900 ${className}`}
    />
  );
}
