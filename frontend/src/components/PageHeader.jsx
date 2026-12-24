export function PageHeader({ title, subtitle, actions }) {
  return (
    <header className="mb-6 flex flex-col items-center gap-3 text-center sm:flex-row sm:items-start sm:justify-between sm:text-left">
      <div>
        <h1 className="text-2xl font-bold text-base-content">{title}</h1>
        {subtitle && <p className="mx-auto mt-1 max-w-2xl text-sm text-base-content/70 sm:mx-0">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">{actions}</div>}
    </header>
  );
}
