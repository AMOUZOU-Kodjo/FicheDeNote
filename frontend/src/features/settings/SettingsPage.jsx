import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Button } from '../../components/Button.jsx';
import { Card } from '../../components/Card.jsx';
import { ConfirmDialog } from '../../components/ConfirmDialog.jsx';
import { Input } from '../../components/Input.jsx';
import { PageHeader } from '../../components/PageHeader.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { getRepositories } from '../../db/repositories.js';
import { useAutoSave } from '../../hooks/useAutoSave.js';
import { useLocalProfile } from '../../hooks/useLocalProfile.js';

export function SettingsPage() {
  const [profile, updateProfile] = useLocalProfile();
  const [name, setName] = useState(profile.name ?? '');
  const [establishment, setEstablishment] = useState(profile.establishment ?? '');
  const [confirmReset, setConfirmReset] = useState(false);
  const showToast = useToast();
  const repos = getRepositories();
  const pendingCount = useLiveQuery(() => repos.pendingOutboxCount(), [repos], 0);

  const autoSave = useAutoSave((patch) => {
    updateProfile(patch);
    showToast('Profil local enregistré.');
  });

  return (
    <>
      <PageHeader title="Paramètres" subtitle="Profil local et état des données sur cet appareil." />
      <div className="space-y-6">
        <Card title="Profil local" description="Sans compte avant le jalon M4 : ces informations restent sur l'appareil.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input name="name" label="Nom de l'enseignant" value={name} onChange={(event) => {
              setName(event.target.value);
              autoSave({ name: event.target.value });
            }} />
            <Input name="establishment" label="Établissement" value={establishment} onChange={(event) => {
              setEstablishment(event.target.value);
              autoSave({ establishment: event.target.value });
            }} />
          </div>
        </Card>

        <Card title="Données locales" description="Aucune donnée n'est envoyée tant que la synchronisation n'est pas activée.">
          <p className="text-center text-sm text-base-content/80 sm:text-left">
            {pendingCount ?? 0} changement{pendingCount === 1 ? '' : 's'} en attente de synchronisation.
          </p>
          <div className="mt-4 flex justify-center sm:justify-start">
            <Button variant="error" onClick={() => setConfirmReset(true)}>
              Réinitialiser toutes les données locales
            </Button>
          </div>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Réinitialiser les données locales ?"
        message="Toutes les classes, élèves et notes enregistrés sur cet appareil seront définitivement supprimés, y compris les changements non synchronisés. Faites une sauvegarde fichier avant de continuer si disponible."
        confirmLabel="Tout effacer"
        danger
        onCancel={() => setConfirmReset(false)}
        onConfirm={async () => {
          const current = getRepositories();
          await current.db.close();
          await current.db.delete();
          window.location.reload();
        }}
      />
    </>
  );
}
