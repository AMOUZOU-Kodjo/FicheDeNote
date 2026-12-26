export function Card({ id, title, description, actions, children, className = '', large = false }) {
  return (
    <section id={id} className={`card border border-base-300 bg-base-100 p-4 sm:p-6 ${className}`}>
      {(title || description || actions) && (
        <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && <h2 className={`${large ? 'text-xl' : 'text-lg'} font-semibold text-base-content`}>{title}</h2>}
            {description && <p className={`${large ? 'mt-1 text-base' : 'mt-1 text-sm'} text-base-content/70`}>{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      {children}
    </section>
  );
}
