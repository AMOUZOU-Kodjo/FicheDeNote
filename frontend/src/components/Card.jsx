export function Card({ title, description, actions, children, className = '' }) {
  return (
    <section className={`card border border-base-300 bg-base-100 p-4 sm:p-6 ${className}`}>
      {(title || description || actions) && (
        <header className="mb-4 flex flex-col items-center gap-3 text-center sm:flex-row sm:items-start sm:justify-between sm:text-left">
          <div>
            {title && <h2 className="text-lg font-semibold text-base-content">{title}</h2>}
            {description && <p className="mx-auto mt-1 max-w-xl text-sm text-base-content/70 sm:mx-0">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">{actions}</div>}
        </header>
      )}
      {children}
    </section>
  );
}
