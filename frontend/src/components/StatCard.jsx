export function StatCard({ label, value, hint, icon: Icon }) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-box border border-base-300 bg-base-100 p-4 shadow-sm transition-colors hover:border-primary/30">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-base-content/70">{label}</p>
        <p className="mt-1 text-2xl font-bold tabular-nums text-base-content">{value ?? '—'}</p>
        {hint && <p className="mt-0.5 text-xs text-base-content/70">{hint}</p>}
      </div>
      {Icon && (
        <span className="flex size-10 shrink-0 items-center justify-center rounded-field bg-primary/10 text-primary">
          <Icon className="size-5" aria-hidden="true" />
        </span>
      )}
    </div>
  );
}
