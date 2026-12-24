import { useEffect } from 'react';
import { X } from 'lucide-react';
import { Button } from './Button.jsx';

export function Toast({ toast, onDismiss }) {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(onDismiss, toast.undo ? 8000 : 4000);
    return () => clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;
  const tone = toast.tone === 'error' ? 'alert-error' : toast.tone === 'warning' ? 'alert-warning' : 'alert-success';
  return (
    <div className="toast toast-bottom toast-center z-50 w-full max-w-[calc(100vw-2rem)] p-4 sm:toast-end sm:w-auto sm:max-w-md">
      <div className={`alert ${tone} justify-center shadow-md sm:justify-start`} role="status" aria-live="polite">
        <span className="text-sm font-medium">{toast.message}</span>
        {toast.undo && (
          <Button size="sm" variant="ghost" onClick={() => { toast.undo(); onDismiss(); }}>
            Annuler
          </Button>
        )}
        <button type="button" className="btn btn-ghost btn-sm min-h-11 min-w-11" aria-label="Fermer le message" onClick={onDismiss}>
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
