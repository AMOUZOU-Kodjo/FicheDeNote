import { Input } from '../../components/Input.jsx';
import { GRADE_STATUSES, toDecimal } from '../../domain/index.js';

const SHORT_STATUS = [
  { value: GRADE_STATUSES.PRESENT, short: '—', label: 'Présent' },
  { value: GRADE_STATUSES.ABSENT_JUSTIFIED, short: 'AJ', label: 'Absence justifiée' },
  { value: GRADE_STATUSES.ABSENT_UNJUSTIFIED, short: 'ANJ', label: 'Absence non justifiée' },
  { value: GRADE_STATUSES.EXEMPT, short: 'Disp', label: 'Dispense' },
];

/** Une cellule de saisie écrit immédiatement ; la virgule est acceptée et le hors-barème signalé. */
export function GradeCell({ grade, maxScore, onChange, onEnter, inputRef, autoFocus = false, disabled = false }) {
  const status = grade?.status ?? GRADE_STATUSES.PRESENT;
  const value = grade?.value ?? '';
  const decimal = toDecimal(value);
  const outOfRange = status === GRADE_STATUSES.PRESENT && decimal !== null &&
    (decimal.lt(0) || decimal.gt(maxScore));
  const invalid = status === GRADE_STATUSES.PRESENT && value !== '' && value !== null && decimal === null;

  function handleValue(raw) {
    onChange({ value: raw === '' ? null : raw, status: GRADE_STATUSES.PRESENT });
  }

  function handleStatus(nextStatus) {
    onChange({ value: null, status: nextStatus });
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <Input
        ref={inputRef}
        name="grade"
        aria-label="Note"
        inputMode="decimal"
        autoFocus={autoFocus}
        className="w-20"
        inputClassName="min-h-9 text-center font-semibold tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        value={status === GRADE_STATUSES.PRESENT ? String(value ?? '') : ''}
        disabled={disabled || status !== GRADE_STATUSES.PRESENT}
        placeholder="—"
        min={0}
        max={maxScore}
        step="any"
        error={outOfRange ? `Note entre 0 et ${maxScore}` : invalid ? 'Valeur invalide' : ''}
        onChange={(event) => handleValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            onEnter?.();
          }
        }}
      />
      <select
        className="select select-bordered select-xs min-h-8 w-20 bg-base-100 text-xs text-base-content"
        aria-label="Statut de la note"
        title="Statut de la note"
        value={status}
        disabled={disabled}
        onChange={(event) => handleStatus(event.target.value)}
      >
        {SHORT_STATUS.map((option) => (
          <option key={option.value} value={option.value} title={option.label}>
            {option.short}
          </option>
        ))}
      </select>
    </div>
  );
}
