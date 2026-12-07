/** Shown while a page's code chunk is downloading (see React.lazy routes in App.tsx). */
export function PageLoading() {
  return (
    <div className="flex items-center justify-center py-24" role="status" aria-live="polite">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-foreground" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
