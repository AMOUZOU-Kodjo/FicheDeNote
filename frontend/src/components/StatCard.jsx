export function StatCard({ label, value, hint }) {
  return (
    <div className="rounded-box border border-base-300 bg-base-100 p-4 text-center sm:text-left">
      <p className="text-xs font-medium uppercase tracking-wide text-base-content/60">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums text-base-content">{value ?? '—'}</p>
      {hint && <p className="mt-1 text-xs text-base-content/70">{hint}</p>}
    </div>
  );
}
