import { RefreshCw, X } from 'lucide-react';
import { Button } from '../components/Button.jsx';
import { usePwa } from './usePwa.js';

export function UpdateBanner() {
  const { needRefresh, applyUpdate, dismissUpdate } = usePwa();
  if (!needRefresh) return null;

  return (
    <div className="border-b border-base-300 bg-base-100 px-4 py-2" role="status">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <RefreshCw className="size-4 text-primary" aria-hidden="true" />
        <span className="font-medium text-base-content">Une mise à jour est disponible.</span>
        <div className="ml-auto flex gap-2">
          <Button size="sm" variant="outline" onClick={applyUpdate}>Appliquer la mise à jour</Button>
          <Button size="sm" variant="ghost" aria-label="Ignorer la mise à jour" onClick={dismissUpdate}>
            <X className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}
