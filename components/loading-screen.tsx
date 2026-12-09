export function LoadingScreen() {
  return (
    <div className="container py-24" aria-busy="true" aria-live="polite">
      <div className="mx-auto max-w-xl animate-pulse space-y-4 text-center">
        <p lang="ti" className="font-ethiopic text-5xl text-gold/60">
          ፍቕሪ
        </p>
        <div className="mx-auto h-3 w-48 rounded bg-line" />
        <div className="mx-auto h-3 w-32 rounded bg-line" />
        <span className="sr-only">Loading…</span>
      </div>
    </div>
  );
}
