import { useEffect, useState } from 'react';
import { Lock, Plus, Trash2, Unlock } from 'lucide-react';
import { Button } from '../../components/Button.jsx';
import { Card } from '../../components/Card.jsx';
import { ConfirmDialog } from '../../components/ConfirmDialog.jsx';
import { Input } from '../../components/Input.jsx';
import { Modal } from '../../components/Modal.jsx';
import { DEFAULT_PERIOD_WEIGHT } from '../../config/defaults.js';
import { useToast } from '../../context/ToastContext.jsx';

export function PeriodManager({ activeYear, periods, repos, openCreate = false, onCreateHandled }) {
  const showToast = useToast();
  const [open, setOpen] = useState(false);
  const [order, setOrder] = useState('1');
  const [weight, setWeight] = useState(String(DEFAULT_PERIOD_WEIGHT));
  const [toDelete, setToDelete] = useState(null);
  const [toClose, setToClose] = useState(null);

  useEffect(() => {
    if (!openCreate) return;
    setOrder(String(periods.length + 1));
    setOpen(true);
    onCreateHandled?.();
  }, [openCreate, periods.length, onCreateHandled]);

  async function addPeriod(event) {
    event.preventDefault();
    await repos.period.save({
      year_id: activeYear.id,
      order: Number(order),
      weight: Number(weight),
      status: 'open',
    });
    setOpen(false);
    showToast(`Période ${order} ajoutée.`);
  }

  return (
    <Card
      title={`Périodes · ${activeYear.label}`}
      description="Clôturez une période pour figer ses notes et ses résultats."
      actions={
        <Button size="sm" variant="outline" onClick={() => { setOrder(String(periods.length + 1)); setOpen(true); }}>
          <Plus className="size-4" aria-hidden="true" /> Période
        </Button>
      }
    >
      {periods.length === 0 ? (
        <p className="rounded-box border border-dashed border-base-300 bg-base-200/30 p-4 text-center text-sm text-base-content/70">
          Aucune période. Ajoutez la première pour commencer à saisir des notes.
        </p>
      ) : (
        <ul className="space-y-2.5">
          {periods.map((period) => {
            const closed = period.status === 'closed';
            return (
              <li key={period.id} className="flex flex-wrap items-center justify-between gap-3 rounded-box border border-base-300 bg-base-100 p-3">
                <div className="flex items-center gap-3">
                  <span className={`flex size-9 shrink-0 items-center justify-center rounded-field text-xs font-bold ${
                    closed ? 'bg-warning/10 text-warning' : 'bg-primary/10 text-primary'
                  }`}>
                    P{period.order}
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-base-content">Période {period.order}</p>
                      <span className={`badge badge-xs ${closed ? 'badge-warning' : 'badge-success'}`}>
                        {closed ? 'Clôturée' : 'Ouverte'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-base-content/70">
                      Poids {period.weight}
                      {closed && period.closed_at ? ` · figée le ${new Date(period.closed_at).toLocaleDateString('fr-FR')}` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {closed ? (
                    <Button size="xs" variant="outline" onClick={async () => {
                      try {
                        await repos.reopenPeriod(period.id);
                        showToast(`Période ${period.order} rouverte.`);
                      } catch {
                        showToast('Impossible de rouvrir la période.', { tone: 'error' });
                      }
                    }}>
                      <Unlock className="size-3.5" aria-hidden="true" /> Rouvrir
                    </Button>
                  ) : (
                    <Button size="xs" variant="outline" onClick={() => setToClose(period)}>
                      <Lock className="size-3.5" aria-hidden="true" /> Clôturer
                    </Button>
                  )}
                  <Button
                    size="xs"
                    variant="ghost"
                    className="text-error hover:text-error"
                    aria-label={`Supprimer la période ${period.order}`}
                    onClick={() => setToDelete(period)}
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Modal open={open} title="Nouvelle période" onClose={() => setOpen(false)}
        footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Annuler</Button><Button type="submit" form="period-form">Ajouter</Button></>}>
        <form id="period-form" onSubmit={addPeriod} className="space-y-4">
          <Input name="order" label="Numéro d’ordre" type="number" min="1" inputMode="numeric" value={order} onChange={(e) => setOrder(e.target.value)} required />
          <Input name="weight" label="Poids dans la moyenne annuelle" type="number" min="0.1" step="0.1" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)}
            required hint="Exemple : 1 pour un poids égal entre périodes, 2 pour compter double." />
        </form>
      </Modal>

      <ConfirmDialog
        open={toDelete !== null}
        title="Supprimer la période ?"
        message={`Supprimer la période ${toDelete?.order ?? ''} ? Les notes associées restent archivées sur l’appareil et cette action peut être annulée.`}
        confirmLabel="Supprimer"
        danger
        onCancel={() => setToDelete(null)}
        onConfirm={async () => {
          const deleted = await repos.period.remove(toDelete.id);
          setToDelete(null);
          showToast(`Période ${deleted.order} supprimée.`, {
            undo: () => repos.period.save({ ...deleted, deleted_at: undefined }),
          });
        }}
      />

      <ConfirmDialog
        open={toClose !== null}
        title="Clôturer la période ?"
        message={`Clôturer la période ${toClose?.order ?? ''} ? Les notes, évaluations, résultats et modèles seront figés. Vous pourrez la rouvrir plus tard.`}
        confirmLabel="Clôturer"
        onCancel={() => setToClose(null)}
        onConfirm={async () => {
          const period = toClose;
          setToClose(null);
          try {
            await repos.closePeriod(period.id);
            showToast(`Période ${period.order} clôturée. Les résultats sont figés.`);
          } catch {
            showToast('Impossible de clôturer la période.', { tone: 'error' });
          }
        }}
      />
    </Card>
  );
}
