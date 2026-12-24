import { useEffect } from 'react';

export function Modal({ open, title, onClose, children, footer }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="modal modal-open" role="dialog" aria-modal="true" aria-label={title}>
      <div className="modal-backdrop" onClick={onClose} aria-hidden="true" />
      <div className="modal-box max-w-lg border border-base-300 bg-base-100 text-base-content">
        <h2 className="text-center text-lg font-semibold sm:text-left">{title}</h2>
        <div className="mt-4">{children}</div>
        {footer && <div className="modal-action mt-6 justify-center sm:justify-end">{footer}</div>}
      </div>
    </div>
  );
}
