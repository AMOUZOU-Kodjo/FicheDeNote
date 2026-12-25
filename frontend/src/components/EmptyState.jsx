import { Button } from './Button.jsx';

export function EmptyState({ title, description, actionLabel, onAction, actionVariant = 'primary', icon: Icon, className = '' }) {
  return (
    <div className={`rounded-box border border-dashed border-base-300 bg-base-100 p-6 text-center sm:p-8 ${className}`}>
      {Icon && (
        <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-base-200">
          <Icon className="size-7 text-primary" aria-hidden="true" />
        </div>
      )}
      <h3 className="text-base font-semibold text-base-content sm:text-lg">{title}</h3>
      {description && <p className="mx-auto mt-2 max-w-md text-sm text-base-content/70">{description}</p>}
      {actionLabel && onAction && (
        <Button variant={actionVariant} className="mt-5" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
