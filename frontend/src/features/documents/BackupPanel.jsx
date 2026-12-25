import { useRef, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { Button } from '../../components/Button.jsx';
import { Card } from '../../components/Card.jsx';
import { Modal } from '../../components/Modal.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import {
  backupSummary,
  exportBackup,
  importBackup,
  parseBackupJson,
  serializeBackup,
} from '../../db/backup.js';

export function BackupPanel({ repos, primary = false }) {
  const [pending, setPending] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);
  const showToast = useToast();

  async function handleExport() {
    setBusy(true);
    setError('');
    try {
      const backup = await exportBackup(repos.db);
      const content = serializeBackup(backup);
      const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `carnet-de-notes-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast('Sauvegarde fichier téléchargée.');
    } catch (cause) {
      setError(`Sauvegarde impossible : ${cause.message}`);
    } finally {
      setBusy(false);
    }
  }

  async function handleFile(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError('');
    try {
      const backup = parseBackupJson(await file.text());
      setPending({ backup, summary: backupSummary(backup) });
    } catch (cause) {
      setError(`Fichier invalide : ${cause.message}`);
    }
  }

  async function handleRestore(mode) {
    if (!pending) return;
    setBusy(true);
    try {
      await importBackup(repos.db, pending.backup, { mode });
      showToast('Sauvegarde restaurée sur cet appareil.');
      window.location.reload();
    } catch (cause) {
      setError(`Restauration impossible : ${cause.message}`);
      setBusy(false);
      setPending(null);
    }
  }

  return (
    <Card
      title="Sauvegarde fichier"
      description="Conservez une copie complète sur un support externe ; restauration possible sans réseau."
    >
      <div className="flex flex-wrap gap-2">
        <Button variant={primary ? 'primary' : 'outline'} onClick={handleExport} disabled={busy}>
          <Download className="size-4" aria-hidden="true" /> Télécharger la sauvegarde
        </Button>
        <Button variant="outline" onClick={() => fileRef.current?.click()} disabled={busy}>
          <Upload className="size-4" aria-hidden="true" /> Restaurer une sauvegarde
        </Button>
        <input ref={fileRef} type="file" accept=".json,application/json" className="hidden"
          aria-label="Fichier de sauvegarde JSON" onChange={handleFile} />
      </div>
      {error && <p className="mt-3 text-sm text-error" role="alert">{error}</p>}

      <Modal
        open={Boolean(pending)}
        title="Restaurer cette sauvegarde ?"
        onClose={() => setPending(null)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setPending(null)}>Annuler</Button>
            <Button variant="outline" onClick={() => handleRestore('merge')} disabled={busy}>
              Fusionner
            </Button>
            <Button variant="error" onClick={() => handleRestore('replace')} disabled={busy}>
              Remplacer tout
            </Button>
          </>
        }
      >
        {pending && (
          <div className="space-y-2 text-sm">
            <p>Fichier du {pending.summary.exported_at.slice(0, 10)} : {pending.summary.entities} fiche(s) et {pending.summary.outbox} opération(s) en attente.</p>
            <p className="text-base-content/70">
              « Fusionner » conserve les données présentes sur l’appareil et ajoute la sauvegarde.
              « Remplacer tout » efface les données locales, y compris les changements non synchronisés.
            </p>
          </div>
        )}
      </Modal>
    </Card>
  );
}
