import { useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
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
      {students.map((student, studentIndex) => (
        <div
          key={student.id}
          className={`flex items-center justify-between gap-3 rounded-box border bg-base-100 p-3 ${
            studentIndex === index ? 'border-primary' : 'border-base-300'
          }`}
        >
          <button
            type="button"
            className="min-w-0 flex-1 text-left text-sm font-medium"
            onClick={() => setIndex(studentIndex)}
          >
            {student.last_name} {student.first_names}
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
      ))}
      <Button className="w-full" onClick={nextStudent} disabled={index >= students.length - 1}>
        <ChevronDown className="size-5" aria-hidden="true" />
        Élève suivant{next ? ` : ${next.last_name} ${next.first_names}` : ''}
      </Button>
    </div>
  );
}
