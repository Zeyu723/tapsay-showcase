/** Instant placeholder shown while a route's params resolve. Server component, no text to translate. */
export function PageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-md animate-pulse px-4 pt-16" aria-busy>
      <div className="h-48 rounded-3xl bg-line" />
      <div className="mt-5 h-24 rounded-3xl bg-line/70" />
    </div>
  );
}
