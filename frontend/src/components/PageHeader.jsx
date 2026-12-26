export function PageHeader({ title, subtitle, actions, large = false }) {
  return (
    <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className={`${large ? 'text-3xl' : 'text-2xl'} font-bold text-base-content`}>{title}</h1>
        {subtitle && <p className={`${large ? 'mt-2 text-base' : 'mt-1 text-sm'} text-base-content/70`}>{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
