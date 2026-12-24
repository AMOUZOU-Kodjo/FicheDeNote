import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '../../components/Button.jsx';
import { Card } from '../../components/Card.jsx';
import { ConfirmDialog } from '../../components/ConfirmDialog.jsx';
import { Input } from '../../components/Input.jsx';
import { Modal } from '../../components/Modal.jsx';
import { Select } from '../../components/Select.jsx';
import { DEFAULT_FORMULA, DEFAULT_PERIOD_TYPE, DEFAULT_PERIOD_WEIGHT } from '../../config/defaults.js';
import { useToast } from '../../context/ToastContext.jsx';

export function SchoolYearManager({ schoolYears, periods, repos }) {
  const showToast = useToast();
  const [yearOpen, setYearOpen] = useState(false);
  const [label, setLabel] = useState('');
  const [periodType, setPeriodType] = useState(DEFAULT_PERIOD_TYPE);
  const [periodForYear, setPeriodForYear] = useState(null);
  const [order, setOrder] = useState('1');
  const [weight, setWeight] = useState(String(DEFAULT_PERIOD_WEIGHT));
  const [toDelete, setToDelete] = useState(null);

  async function addYear(event) {
    event.preventDefault();
    if (!label.trim()) return;
    await repos.school_year.save({ label: label.trim(), period_type: periodType, formula: DEFAULT_FORMULA });
    setLabel('');
    setYearOpen(false);
    showToast('Année scolaire enregistrée sur l’appareil.');
  }

  async function addPeriod(event) {
    event.preventDefault();
    await repos.period.save({
      year_id: periodForYear,
      order: Number(order),
      weight: Number(weight),
      status: 'open',
    });
    setPeriodForYear(null);
    showToast('Période ajoutée.');
  }

  const sortedYears = [...schoolYears].sort((a, b) => b.label.localeCompare(a.label, 'fr'));
  return (
    <Card
      title="Années scolaires et périodes"
      description="Les périodes servent à organiser les moyennes et la moyenne annuelle."
      actions={
        <Button size="sm" onClick={() => setYearOpen(true)}>
          <Plus className="size-4" aria-hidden="true" /> Année scolaire
        </Button>
      }
    >
      {sortedYears.length === 0 && <p className="text-center text-sm text-base-content/70 sm:text-left">Aucune année scolaire.</p>}
      <div className="space-y-3">
        {sortedYears.map((year) => {
          const yearPeriods = periods
            .filter((period) => period.year_id === year.id)
            .sort((a, b) => a.order - b.order);
          return (
            <div key={year.id} className="rounded-box border border-base-300 p-3">
              <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-semibold">{year.label}</p>
                  <p className="text-xs text-base-content/70">{year.period_type}</p>
                </div>
                <div className="flex justify-center gap-2 sm:justify-start">
                  <Button size="sm" variant="outline" onClick={() => { setPeriodForYear(year.id); setOrder(String(yearPeriods.length + 1)); }}>
                    <Plus className="size-4" aria-hidden="true" /> Période
                  </Button>
                  <Button size="sm" variant="ghost" aria-label={`Supprimer ${year.label}`} onClick={() => setToDelete({ repo: repos.school_year, entity: year, label: year.label })}>
                    <Trash2 className="size-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>
              {yearPeriods.length > 0 && (
                <ul className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
                  {yearPeriods.map((period) => (
                    <li key={period.id} className="badge gap-2 border-base-300 bg-base-200 py-2">
                      Période {period.order} · poids {period.weight}
                      <button
                        type="button"
                        className="btn btn-ghost btn-xs min-h-11 min-w-11"
                        aria-label={`Supprimer la période ${period.order}`}
                        onClick={() => setToDelete({ repo: repos.period, entity: period, label: `période ${period.order}` })}
                      >
                        <Trash2 className="size-3" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>

      <Modal open={yearOpen} title="Nouvelle année scolaire" onClose={() => setYearOpen(false)}
        footer={<><Button variant="ghost" onClick={() => setYearOpen(false)}>Annuler</Button><Button type="submit" form="year-form">Enregistrer</Button></>}>
        <form id="year-form" onSubmit={addYear} className="space-y-4">
          <Input name="label" label="Libellé" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="2026-2027" required />
          <Select name="period_type" label="Type de périodes" value={periodType} onChange={(e) => setPeriodType(e.target.value)}
            options={[{ value: 'trimestre', label: 'Trimestres' }, { value: 'semestre', label: 'Semestres' }]} />
        </form>
      </Modal>

      <Modal open={periodForYear !== null} title="Nouvelle période" onClose={() => setPeriodForYear(null)}
        footer={<><Button variant="ghost" onClick={() => setPeriodForYear(null)}>Annuler</Button><Button type="submit" form="period-form">Ajouter</Button></>}>
        <form id="period-form" onSubmit={addPeriod} className="space-y-4">
          <Input name="order" label="Numéro d'ordre" type="number" min="1" inputMode="numeric" value={order} onChange={(e) => setOrder(e.target.value)} required />
          <Input name="weight" label="Poids" type="number" min="0.1" step="0.1" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} required />
        </form>
      </Modal>

      <ConfirmDialog
        open={toDelete !== null}
        title="Supprimer"
        message={`Supprimer ${toDelete?.label ?? ''} ? Cette suppression est enregistrée localement et peut être annulée.`}
        confirmLabel="Supprimer"
        danger
        onCancel={() => setToDelete(null)}
        onConfirm={async () => {
          const { repo, entity, label: name } = toDelete;
          const deleted = await repo.remove(entity.id);
          setToDelete(null);
          showToast(`${name} supprimé.`, { undo: () => repo.save({ ...deleted, deleted_at: undefined }) });
        }}
      />
    </Card>
  );
}
