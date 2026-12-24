import { Button } from './Button.jsx';

export function EmptyState({ title, description, actionLabel, onAction, icon: Icon }) {
  return (
    <div className="rounded-box border border-dashed border-base-300 bg-base-100 p-8 text-center">
      {Icon && <Icon className="mx-auto mb-3 size-10 text-primary" aria-hidden="true" />}
      <h3 className="text-base font-semibold text-base-content">{title}</h3>
      {description && <p className="mx-auto mt-2 max-w-md text-sm text-base-content/70">{description}</p>}
      {actionLabel && onAction && (
        <Button className="mt-4" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
