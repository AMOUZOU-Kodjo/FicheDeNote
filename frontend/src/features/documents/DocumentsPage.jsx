import { FileText } from 'lucide-react';
import { EmptyState } from '../../components/EmptyState.jsx';
import { PageHeader } from '../../components/PageHeader.jsx';

export function DocumentsPage() {
  return (
    <>
      <PageHeader title="Documents" subtitle="Fiches de notes, relevés et rapports statistiques." />
      <EmptyState
        icon={FileText}
        title="Les exports arrivent au jalon M3"
        description="Les fiches PDF et Excel seront générées directement sur cet appareil, sans réseau, à partir du même moteur de calcul."
      />
    </>
  );
}
