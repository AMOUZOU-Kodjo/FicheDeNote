import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, MoreHorizontal } from 'lucide-react';
import { GRADE_STATUSES, toDecimal } from '../../domain/index.js';

const STATUS_OPTIONS = [
  { value: GRADE_STATUSES.PRESENT, short: '—', label: 'Présent' },
  { value: GRADE_STATUSES.ABSENT_JUSTIFIED, short: 'AJ', label: 'Absence justifiée' },
  { value: GRADE_STATUSES.ABSENT_UNJUSTIFIED, short: 'ANJ', label: 'Absence non justifiée' },
  { value: GRADE_STATUSES.EXEMPT, short: 'Disp', label: 'Dispense' },
];

const STATUS_CLASS = {
  [GRADE_STATUSES.ABSENT_JUSTIFIED]: 'bg-info/10 text-info border-info/30',
  [GRADE_STATUSES.ABSENT_UNJUSTIFIED]: 'bg-error/10 text-error border-error/30',
  [GRADE_STATUSES.EXEMPT]: 'bg-warning/10 text-warning border-warning/30',
};

/**
 * Une seule saisie compacte par cellule : la note, ou un pastille de statut
 * lorsqu'il n'est pas « Présent ». Le menu de statut s'ouvre à la demande.
 */
export function GradeCell({ grade, maxScore, onChange, onEnter, inputRef, autoFocus = false, disabled = false }) {
  const status = grade?.status ?? GRADE_STATUSES.PRESENT;
  const value = grade?.value ?? '';
  const decimal = toDecimal(value);
  const outOfRange = status === GRADE_STATUSES.PRESENT && decimal !== null &&
    (decimal.lt(0) || decimal.gt(maxScore));
  const invalid = status === GRADE_STATUSES.PRESENT && value !== '' && value !== null && decimal === null;
  const isPresent = status === GRADE_STATUSES.PRESENT;

  const [menu, setMenu] = useState(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menu) return undefined;
    function onPointerDown(event) {
      if (!menuRef.current?.contains(event.target) && !triggerRef.current?.contains(event.target)) {
        setMenu(null);
      }
    }
    function onKeyDown(event) {
      if (event.key === 'Escape') setMenu(null);
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menu]);

  function openMenu() {
    if (disabled) return;
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setMenu({
      top: Math.min(rect.bottom + 4, window.innerHeight - 164),
      left: Math.max(8, rect.left - 84),
    });
  }

  function handleValue(raw) {
    onChange({ value: raw === '' ? null : raw, status: GRADE_STATUSES.PRESENT });
  }

  function handleStatus(nextStatus) {
    setMenu(null);
    onChange({ value: null, status: nextStatus });
  }

  const currentOption = STATUS_OPTIONS.find((option) => option.value === status) ?? STATUS_OPTIONS[0];

  return (
    <div className="group/cell relative flex items-center gap-0.5">
      {isPresent ? (
        <input
          ref={inputRef}
          name="grade"
          aria-label="Note"
          aria-invalid={Boolean(outOfRange || invalid)}
          inputMode="decimal"
          autoFocus={autoFocus}
          disabled={disabled}
          placeholder="—"
          min={0}
          max={maxScore}
          step="any"
          value={String(value ?? '')}
          onChange={(event) => handleValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              onEnter?.();
            } else if (event.key === 'Escape' && value !== '') {
              handleValue('');
            }
          }}
          className={`input input-bordered h-11 w-16 min-h-0 bg-base-100 px-1.5 text-center text-sm font-semibold tabular-nums text-base-content placeholder:font-normal placeholder:text-base-content/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 sm:h-9 ${
            outOfRange || invalid ? 'input-error' : ''
          }`}
        />
      ) : (
        <button
          ref={triggerRef}
          type="button"
          aria-label="Statut de la note"
          aria-haspopup="menu"
          aria-expanded={Boolean(menu)}
          title={currentOption.label}
          disabled={disabled}
          onClick={openMenu}
          className={`h-11 min-h-0 rounded-field border px-2 text-xs font-bold sm:h-9 ${
            STATUS_CLASS[status] ?? 'bg-base-200 text-base-content'
          }`}
        >
          {currentOption.short}
        </button>
      )}

      {isPresent && (
        <button
          ref={triggerRef}
          type="button"
          aria-label="Statut de la note"
          aria-haspopup="menu"
          aria-expanded={Boolean(menu)}
          title="Changer le statut (absence, dispense)"
          disabled={disabled}
          onClick={openMenu}
          className="flex size-11 shrink-0 items-center justify-center rounded-field text-base-content/70 transition-opacity hover:bg-base-200 hover:text-primary sm:size-8 sm:opacity-0 sm:group-hover/cell:opacity-100 sm:focus-visible:opacity-100"
        >
          <MoreHorizontal className="size-4" aria-hidden="true" />
        </button>
      )}

      {(outOfRange || invalid) && (
        <span
          role="alert"
          className="absolute top-full left-0 z-10 mt-0.5 whitespace-nowrap rounded-field bg-error/10 px-1.5 py-0.5 text-xs font-semibold text-error"
        >
          {outOfRange ? `Note entre 0 et ${maxScore}` : 'Valeur invalide'}
        </span>
      )}

      {menu && createPortal(
        <div
          ref={menuRef}
          role="menu"
          aria-label="Statut de la note"
          style={{ position: 'fixed', top: menu.top, left: menu.left, zIndex: 60 }}
          className="w-44 rounded-box border border-base-300 bg-base-100 p-1 shadow-lg"
        >
          {STATUS_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              role="menuitem"
              onClick={() => handleStatus(option.value)}
              className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-field px-2.5 py-2 text-left text-sm transition-colors hover:bg-base-200 ${
                option.value === status ? 'font-bold text-primary' : 'text-base-content'
              }`}
            >
              <span>{option.label}</span>
              <span className="flex items-center gap-1.5 text-base-content/70">
                {option.short}
                {option.value === status && <Check className="size-3.5 text-primary" aria-hidden="true" />}
              </span>
            </button>
          ))}
        </div>,
        document.body,
      )}
    </div>
  );
}
