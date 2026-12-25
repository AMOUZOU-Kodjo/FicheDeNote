import { useRef } from 'react';
import { Trash2 } from 'lucide-react';
import { Button } from '../../components/Button.jsx';
import { GradeCell } from './GradeCell.jsx';

function isFilled(grade) {
  if (!grade) return false;
  if (grade.status && grade.status !== 'present') return true;
  return grade.value !== null && grade.value !== undefined && grade.value !== '';
}

function initials(student) {
  return `${student.last_name?.[0] ?? ''}${student.first_names?.[0] ?? ''}`.toUpperCase() || '?';
}

/** Grille de saisie : en-têtes et colonne des noms fixes, Entrée = élève suivant. */
export function GradeGrid({ students, assessments, gradesByKey, onGradeChange, onDeleteAssessment, disabled = false }) {
  const inputs = useRef({});

  function focusNext(studentIndex, assessmentIndex) {
    const targetStudent = studentIndex + 1 < students.length ? studentIndex + 1 : 0;
    const targetAssessment =
      studentIndex + 1 < students.length ? assessmentIndex : assessmentIndex + 1;
    if (targetAssessment >= assessments.length) return;
    inputs.current[`${students[targetStudent].id}\u0000${targetAssessment}`]?.focus();
  }

  if (assessments.length === 0 || students.length === 0) return null;

  return (
    <div className="max-h-[65vh] overflow-auto rounded-box border border-base-300 bg-base-100">
      <table className="table table-sm w-max border-collapse">
        <thead className="bg-base-200/80">
          <tr>
            <th className="sticky-left sticky-top min-w-52 border-b border-r border-base-300 px-3 py-3 text-xs font-bold uppercase tracking-wide text-base-content/70">
              Élève
            </th>
            {assessments.map((assessment) => (
              <th key={assessment.id} className="sticky-top border-b border-r border-base-300 px-3 py-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-left">
                    <span className="block whitespace-nowrap text-xs font-bold text-base-content">{assessment.label}</span>
                    <span className="badge badge-ghost badge-xs mt-0.5 font-normal text-base-content/70">/{assessment.max_score}</span>
                  </div>
                  {onDeleteAssessment && (
                    <Button
                      size="xs"
                      variant="ghost"
                      className="text-error/70 hover:text-error"
                      aria-label={`Supprimer l’évaluation ${assessment.label}`}
                      title="Supprimer cette évaluation"
                      disabled={disabled}
                      onClick={() => onDeleteAssessment(assessment)}
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </Button>
                  )}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {students.map((student, studentIndex) => (
            <tr key={student.id} className="transition-colors even:bg-base-200/30 hover:bg-primary/5">
              <th className="sticky-left border-b border-r border-base-300 px-3 py-2 font-medium">
                <div className="flex items-center gap-2">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                    {initials(student)}
                  </span>
                  <span className="whitespace-nowrap text-sm text-base-content">
                    {student.last_name} {student.first_names}
                    {student.number != null && (
                      <span className="ml-1.5 text-xs font-normal text-base-content/50">#{student.number}</span>
                    )}
                  </span>
                </div>
              </th>
              {assessments.map((assessment, assessmentIndex) => (
                <td key={assessment.id} className="border-b border-r border-base-300 px-3 py-2">
                  <GradeCell
                    grade={gradesByKey[`${assessment.id}\u0000${student.id}`]}
                    maxScore={assessment.max_score}
                    disabled={disabled}
                    onChange={(grade) => onGradeChange(assessment, student, grade)}
                    onEnter={() => focusNext(studentIndex, assessmentIndex)}
                    inputRef={(element) => {
                      inputs.current[`${student.id}\u0000${assessmentIndex}`] = element;
                    }}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        <tfoot className="bg-base-200/60 text-xs text-base-content/70">
          <tr>
            <th className="sticky-left border-r border-base-300 px-3 py-2 text-left font-semibold">Notes saisies</th>
            {assessments.map((assessment) => {
              const count = students.filter((student) =>
                isFilled(gradesByKey[`${assessment.id}\u0000${student.id}`]),
              ).length;
              return (
                <td key={assessment.id} className="border-r border-base-300 px-3 py-2 text-center tabular-nums">
                  <span className="font-semibold text-base-content">{count}</span> / {students.length}
                </td>
              );
            })}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
