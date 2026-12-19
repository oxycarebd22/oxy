export default function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-center">
        <div
          className="mx-auto mb-6 h-12 w-12 animate-spin rounded-full border-4 border-oxy-border border-t-oxy-cyan-400"
          role="status"
          aria-label="Loading"
        />
        <p className="text-oxy-muted">Loading...</p>
      </div>
    </div>
  );
}
