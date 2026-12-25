import { useRef, useState } from 'react';
import { ChevronDown, UserRound } from 'lucide-react';
import { Button } from '../../components/Button.jsx';
import { GradeCell } from './GradeCell.jsx';

/** Sur mobile : une évaluation à la fois, en liste, avec bouton « élève suivant ». */
export function GradeList({ students, assessment, gradesByKey, onGradeChange, disabled = false }) {
  const [index, setIndex] = useState(0);
  const inputs = useRef({});
  const next = students[index + 1];

  function nextStudent() {
    const target = Math.min(index + 1, students.length - 1);
    setIndex(target);
    inputs.current[students[target]?.id]?.focus();
  }

  if (!assessment || students.length === 0) return null;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-1 text-xs text-base-content/70">
        <span className="font-semibold uppercase tracking-wide">{assessment.label} · /{assessment.max_score}</span>
        <span>Élève {index + 1} / {students.length}</span>
      </div>
      <div className="space-y-2">
        {students.map((student, studentIndex) => {
          const active = studentIndex === index;
          return (
            <div
              key={student.id}
              className={`flex items-center gap-3 rounded-box border p-3 transition-colors ${
                active ? 'border-primary bg-primary/5 shadow-sm' : 'border-base-300 bg-base-100'
              }`}
            >
              <button
                type="button"
                className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                onClick={() => setIndex(studentIndex)}
              >
                <span className={`flex size-9 shrink-0 items-center justify-center rounded-full ${
                  active ? 'bg-primary text-primary-content' : 'bg-base-200 text-base-content/70'
                }`}>
                  <UserRound className="size-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-base-content">
                    {student.last_name} {student.first_names}
                  </span>
                  {student.number != null && (
                    <span className="block text-xs text-base-content/70">N° {student.number}</span>
                  )}
                </span>
              </button>
              <GradeCell
                grade={gradesByKey[`${assessment.id}\u0000${student.id}`]}
                maxScore={assessment.max_score}
                disabled={disabled}
                onChange={(grade) => onGradeChange(assessment, student, grade)}
                onEnter={nextStudent}
                inputRef={(element) => {
                  inputs.current[student.id] = element;
                }}
              />
            </div>
          );
        })}
      </div>
      <Button className="sticky bottom-2 w-full shadow-md" onClick={nextStudent} disabled={index >= students.length - 1}>
        <ChevronDown className="size-5" aria-hidden="true" />
        Élève suivant{next ? ` : ${next.last_name} ${next.first_names}` : ''}
      </Button>
    </div>
  );
}
