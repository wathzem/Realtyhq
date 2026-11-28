export default function Loading() {
  return (
    <div className="animate-pulse space-y-6" aria-busy="true" aria-label="Loading">
      <div className="h-10 w-56 rounded-xl bg-white/[0.04]" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-24 rounded-3xl bg-white/[0.03]" />)}
      </div>
      <div className="h-72 rounded-3xl bg-white/[0.03]" />
    </div>
  );
}
