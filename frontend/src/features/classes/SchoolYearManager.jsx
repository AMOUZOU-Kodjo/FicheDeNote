import { useState } from 'react';
import { CalendarDays, Plus, Trash2 } from 'lucide-react';
import { Button } from '../../components/Button.jsx';
import { ConfirmDialog } from '../../components/ConfirmDialog.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { Input } from '../../components/Input.jsx';
import { Modal } from '../../components/Modal.jsx';
import { Select } from '../../components/Select.jsx';
import { DEFAULT_FORMULA, DEFAULT_PERIOD_TYPE } from '../../config/defaults.js';
import { useToast } from '../../context/ToastContext.jsx';

export function SchoolYearManager({ schoolYears, classes, activeYear, onSelectYear, emptyActionVariant = 'outline', repos }) {
  const showToast = useToast();
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState('');
  const [periodType, setPeriodType] = useState(DEFAULT_PERIOD_TYPE);
  const [toDelete, setToDelete] = useState(null);

  async function addYear(event) {
    event.preventDefault();
    if (!label.trim()) return;
    const saved = await repos.school_year.save({ label: label.trim(), period_type: periodType, formula: DEFAULT_FORMULA });
    setLabel('');
    setOpen(false);
    onSelectYear(saved.id);
    showToast(`Année scolaire « ${saved.label} » créée.`);
  }

  return (
    <section className="rounded-box border border-base-300 bg-base-100 p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-field bg-primary/10 text-primary">
            <CalendarDays className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-bold text-base-content">Année scolaire active</h2>
            <p className="text-xs text-base-content/70">Toutes les sections ci-dessous s’appliquent à cette année.</p>
          </div>
        </div>
        <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
          <Plus className="size-4" aria-hidden="true" /> Nouvelle année
        </Button>
      </div>

      {schoolYears.length === 0 ? (
        <EmptyState
          className="mt-4"
          icon={CalendarDays}
          title="Commencez par créer une année scolaire"
          description="Exemple : 2026-2027, avec des trimestres ou des semestres."
          actionLabel="Créer une année scolaire"
          actionVariant={emptyActionVariant}
          onAction={() => setOpen(true)}
        />
      ) : (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {schoolYears.map((year) => {
            const isActive = year.id === activeYear?.id;
            const count = classes.filter((item) => item.year_id === year.id).length;
            return (
              <div key={year.id} className={`flex items-center gap-1 rounded-field border p-0.5 ${
                isActive ? 'border-primary/40 bg-primary/5' : 'border-base-300 bg-base-100'
              }`}>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => onSelectYear(year.id)}
                  aria-pressed={isActive}
                  className={`min-h-9 ${isActive ? 'bg-primary/10 text-primary hover:bg-primary/15' : ''}`}
                >
                  {year.label}
                  <span className={`badge badge-xs ${isActive ? 'badge-primary-content/20 border-0' : 'badge-ghost'}`}>
                    {count} cl.{count > 1 ? 'es' : ''}
                  </span>
                </Button>
                {isActive && (
                  <Button
                    size="xs"
                    variant="ghost"
                    className="text-error hover:text-error"
                    aria-label={`Supprimer l’année ${year.label}`}
                    title="Supprimer cette année"
                    onClick={() => setToDelete(year)}
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal open={open} title="Nouvelle année scolaire" onClose={() => setOpen(false)}
        footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Annuler</Button><Button type="submit" form="year-form">Créer l’année</Button></>}>
        <form id="year-form" onSubmit={addYear} className="space-y-4">
          <Input name="label" label="Libellé" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="2026-2027" required />
          <Select name="period_type" label="Type de périodes" value={periodType} onChange={(e) => setPeriodType(e.target.value)}
            options={[{ value: 'trimestre', label: 'Trimestres' }, { value: 'semestre', label: 'Semestres' }]} />
        </form>
      </Modal>

      <ConfirmDialog
        open={toDelete !== null}
        title="Supprimer l’année scolaire ?"
        message={`Supprimer « ${toDelete?.label ?? ''} » et ses périodes, classes, élèves et notes associés ? Les données restent archivées sur l’appareil et cette action peut être annulée.`}
        confirmLabel="Supprimer"
        danger
        onCancel={() => setToDelete(null)}
        onConfirm={async () => {
          const deleted = await repos.school_year.remove(toDelete.id);
          setToDelete(null);
          onSelectYear(null);
          showToast(`Année « ${deleted.label} » supprimée.`, {
            undo: () => repos.school_year.save({ ...deleted, deleted_at: undefined }),
          });
        }}
      />
    </section>
  );
}
