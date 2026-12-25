import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '../../components/Button.jsx';
import { Card } from '../../components/Card.jsx';
import { ConfirmDialog } from '../../components/ConfirmDialog.jsx';
import { Input } from '../../components/Input.jsx';
import { PageHeader } from '../../components/PageHeader.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { getRepositories } from '../../db/repositories.js';
import { BackupPanel } from '../documents/BackupPanel.jsx';
import { ConflictsPanel } from './ConflictsPanel.jsx';
import { useAutoSave } from '../../hooks/useAutoSave.js';
import { useLocalProfile } from '../../hooks/useLocalProfile.js';
import { useAuthSession } from '../../hooks/useAuthSession.js';

export function SettingsPage() {
  const [profile, updateProfile] = useLocalProfile();
  const [name, setName] = useState(profile.name ?? '');
  const [establishment, setEstablishment] = useState(profile.establishment ?? '');
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const { session, busy, register, login, logout } = useAuthSession();
  const showToast = useToast();
  const repos = getRepositories();
  const location = useLocation();
  const pendingCount = useLiveQuery(() => repos.pendingOutboxCount(), [repos], 0);
  const rejectedOps = useLiveQuery(() => repos.listRejectedOps(), [repos], []);
  const conflicts = useLiveQuery(() => repos.listConflicts(), [repos], []);

  useEffect(() => {
    if (location.hash !== '#conflicts') return;
    document.getElementById('conflicts')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [location.hash]);

  const autoSave = useAutoSave((patch) => {
    updateProfile(patch);
    showToast('Profil local enregistré.');
  });

  return (
    <>
      <PageHeader title="Paramètres" subtitle="Profil local et état des données sur cet appareil." />
      <div className="space-y-6">
        <Card title="Profil local" description="Ces informations restent sur l’appareil. Connectez un compte pour rattacher les données locales.">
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

        <Card title="Compte enseignant" description="Connectez-vous pour rattacher les données locales à votre compte. Les données restent accessibles sur l’appareil.">
          {session?.teacher ? (
            <div className="space-y-3">
              <p className="text-sm">Connecté en tant que <span className="font-medium">{session.teacher.email}</span>.</p>
              <p className="text-sm text-base-content/70">Les données locales sont rattachées à ce compte sur cet appareil.</p>
              {session.attached?.keptExistingAccountDb && (
                <p className="text-sm text-warning" role="status">Une base locale existait déjà pour ce compte sur cet appareil ; elle a été conservée.</p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" disabled={busy} onClick={() => {
                  if ((pendingCount ?? 0) > 0) setConfirmLogout(true);
                  else logout().then(() => showToast('Déconnecté. Les données locales restent sur cet appareil.')).catch((e) => setAuthError(e.message));
                }}>{busy ? 'Traitement…' : 'Se déconnecter'}</Button>
              </div>
            </div>
          ) : (
            <form className="space-y-3" onSubmit={async (event) => {
              event.preventDefault();
              setAuthError('');
              try {
                const action = authMode === 'register' ? register : login;
                const result = await action({ email, password, name });
                setPassword('');
                return result;
              } catch (e) {
                const isNetworkError = !e.status && e instanceof TypeError;
                setAuthError(
                  e.message === 'invalid_credentials' ? 'Email ou mot de passe incorrect.'
                    : e.message === 'email_already_used' ? 'Cet email est déjà utilisé : essayez de vous connecter.'
                      : isNetworkError ? 'Serveur inaccessible : il se réveille peut-être après une pause. Réessayez dans quelques secondes.'
                        : e.message || 'Impossible de contacter le serveur.',
                );
              }
            }}>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input name="email" label="Email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
                <Input name="password" label="Mot de passe" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required />
              </div>
              {authError && <p className="text-sm text-error" role="alert">{authError}</p>}
              <div className="flex flex-wrap items-center gap-2">
                <Button type="submit" disabled={busy}>{busy ? 'Traitement…' : (authMode === 'register' ? 'Créer un compte' : 'Se connecter')}</Button>
                <Button type="button" variant="ghost" onClick={() => { setAuthMode(authMode === 'register' ? 'login' : 'register'); setAuthError(''); }}>
                  {authMode === 'register' ? 'J’ai déjà un compte' : 'Créer un compte'}
                </Button>
              </div>
              <p className="text-xs text-base-content/70">Le mot de passe doit contenir au moins 8 caractères. La session expirée ne supprime pas les données locales.</p>
            </form>
          )}
        </Card>

        <Card title="Données locales" description="Aucune donnée n'est envoyée tant que la synchronisation n'est pas activée.">
          <p className="text-sm text-base-content/80">
            {pendingCount ?? 0} changement{pendingCount === 1 ? '' : 's'} en attente de synchronisation.
          </p>
          <p className="mt-2 text-sm text-base-content/70">
            L’application, les polices et les documents sont installés sur l’appareil : tout fonctionne en mode avion.
          </p>
          <div className="mt-4">
            <Button variant="error" className="w-full sm:w-auto" onClick={() => setConfirmReset(true)}>
              Réinitialiser toutes les données locales
            </Button>
          </div>
        </Card>

        {(rejectedOps ?? []).length > 0 && (
          <Card
            title="Changements refusés par le serveur"
            description="Ces opérations n’ont pas été acceptées. Rien n’est perdu sur cet appareil : vous pouvez les renvoyer."
          >
            <ul className="space-y-2">
              {rejectedOps.map((op) => (
                <li key={op.op_seq} className="flex flex-wrap items-center gap-2 rounded-field border border-base-300 bg-base-200/40 px-3 py-2 text-sm">
                  <AlertTriangle className="size-4 shrink-0 text-warning" aria-hidden="true" />
                  <span className="font-medium">{op.entity}</span>
                  <span className="text-base-content/70">· {op.error ?? 'refusé'}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3">
              <Button
                size="sm"
                variant="outline"
                onClick={async () => {
                  try {
                    const count = await repos.retryRejectedOps();
                    showToast(`${count} changement${count > 1 ? 's' : ''} remis en attente. Cliquez sur Synchroniser.`);
                  } catch {
                    showToast('Impossible de préparer le renvoi.', { tone: 'error' });
                  }
                }}
              >
                <RefreshCw className="size-4" aria-hidden="true" />
                Réessayer l’envoi
              </Button>
            </div>
          </Card>
        )}

        <ConflictsPanel primary={Boolean(session?.teacher) && (conflicts ?? []).length > 0} />

        <BackupPanel repos={repos} primary={Boolean(session?.teacher) && (conflicts ?? []).length === 0} />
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

      <ConfirmDialog
        open={confirmLogout}
        title="Se déconnecter ?"
        message="Des changements ne sont pas encore synchronisés. Ils resteront sur cet appareil, mais la synchronisation reprendra seulement après reconnexion."
        confirmLabel="Se déconnecter"
        danger
        onCancel={() => setConfirmLogout(false)}
        onConfirm={async () => {
          setConfirmLogout(false);
          try {
            await logout();
            showToast('Déconnecté. Les données locales restent sur cet appareil.');
          } catch (e) {
            setAuthError(e.message);
          }
        }}
      />
    </>
  );
}
