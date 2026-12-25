import { useRef } from 'react';
import { Trash2 } from 'lucide-react';
import { Button } from '../../components/Button.jsx';
import { GradeCell } from './GradeCell.jsx';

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
    <div className="max-h-[70vh] overflow-auto rounded-box border border-base-300 bg-base-100">
      <table className="table table-sm w-max">
        <thead>
          <tr>
            <th className="sticky-left sticky-top min-w-44">Élève</th>
            {assessments.map((assessment) => (
              <th key={assessment.id} className="sticky-top whitespace-nowrap">
                <div className="flex items-center justify-between gap-1">
                  <span>
                    {assessment.label}
                    <span className="ml-1 text-xs font-normal text-base-content/60">/{assessment.max_score}</span>
                  </span>
                  {onDeleteAssessment && (
                    <Button
                      size="xs"
                      variant="ghost"
                      className="text-error"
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
            <tr key={student.id}>
              <th className="sticky-left whitespace-nowrap font-medium">
                {student.last_name} {student.first_names}
              </th>
              {assessments.map((assessment, assessmentIndex) => (
                <td key={assessment.id} className="py-1">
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
      </table>
    </div>
  );
}
