import { useState } from 'react';
import { Button } from '../../components/Button.jsx';
import { Input } from '../../components/Input.jsx';
import { Modal } from '../../components/Modal.jsx';
import { Select } from '../../components/Select.jsx';
import { ASSESSMENT_TYPE_LABELS } from '../../config/labels.js';
import { DEFAULT_ASSESSMENT_TYPE, DEFAULT_MAX_SCORE } from '../../config/defaults.js';
import { useToast } from '../../context/ToastContext.jsx';

export function AssessmentDialog({ open, onClose, courseId, periodId, repos }) {
  const showToast = useToast();
  const [type, setType] = useState(DEFAULT_ASSESSMENT_TYPE);
  const [label, setLabel] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [maxScore, setMaxScore] = useState(String(DEFAULT_MAX_SCORE));
  const [error, setError] = useState('');

  async function save(event) {
    event.preventDefault();
    const max = Number(maxScore);
    if (!Number.isFinite(max) || max <= 0) {
      setError('Le barème doit être supérieur à 0.');
      return;
    }
    try {
      await repos.assessment.save({
        course_id: courseId,
        period_id: periodId,
        type,
        label: label.trim() || ASSESSMENT_TYPE_LABELS[type],
        date,
        max_score: max,
      });
      setLabel('');
      setError('');
      setMaxScore(String(DEFAULT_MAX_SCORE));
      onClose();
      showToast('Évaluation créée sur l’appareil.');
    } catch (e) {
      setError(e?.userMessage ?? 'Impossible de créer une évaluation : la période est clôturée.');
    }
  }

  return (
    <Modal open={open} title="Nouvelle évaluation" onClose={onClose}
      footer={<><Button variant="ghost" onClick={onClose}>Annuler</Button><Button type="submit" form="assessment-form">Créer</Button></>}>
      <form id="assessment-form" onSubmit={save} className="space-y-4">
        <Select name="type" label="Type" value={type} onChange={(event) => setType(event.target.value)}
          options={Object.entries(ASSESSMENT_TYPE_LABELS).map(([value, labelText]) => ({ value, label: labelText }))} />
        <Input name="label" label="Libellé" value={label} onChange={(event) => setLabel(event.target.value)} placeholder="Interrogation 1" />
        <div className="grid gap-3 sm:grid-cols-2">
          <Input name="date" label="Date" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
          <Input name="max_score" label="Barème" type="number" min="1" step="any" inputMode="decimal" value={maxScore} onChange={(event) => setMaxScore(event.target.value)} required />
        </div>
        <p className="text-xs text-base-content/70">Note maximale de l’évaluation (ex. 10 ou 20) ; la note est ramenée sur 20 pour le calcul.</p>
        {error && <p className="text-sm text-error" role="alert">{error}</p>}
      </form>
    </Modal>
  );
}
