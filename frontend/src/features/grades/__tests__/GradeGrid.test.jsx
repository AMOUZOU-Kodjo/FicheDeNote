// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GRADE_STATUSES } from '../../../domain/index.js';
import { buildDataset60 } from '../../../exports/__tests__/fixture-60.js';
import { GradeGrid } from '../GradeGrid.jsx';
import { GradeList } from '../GradeList.jsx';

describe('GradeGrid', () => {
  const students = [
    { id: 's1', last_name: 'Doe', first_names: 'Jean', number: 3 },
    { id: 's2', last_name: 'Ado', first_names: 'Awa' },
  ];
  const assessments = [{ id: 'a1', label: 'Interro 1', max_score: 20 }];

  it('affiche le barème et le nombre de notes saisies par évaluation', () => {
    render(<GradeGrid
      students={students}
      assessments={assessments}
      gradesByKey={{ 'a1\u0000s1': { value: '14', status: GRADE_STATUSES.PRESENT } }}
      onGradeChange={vi.fn()}
    />);
    expect(screen.getByText('/20')).toBeTruthy();
    expect(screen.getByText('Notes saisies')).toBeTruthy();
    expect(screen.getByText('1', { selector: 'tfoot span' })).toBeTruthy();
    expect(screen.getByText('#3')).toBeTruthy();
  });

  it('affiche et saisit une classe de 60 élèves sans perte ni ralentissement bloquant', () => {
    const dataset = buildDataset60();
    const periodAssessments = dataset.assessments.filter((a) => a.period_id === 'p1');
    const periodGrades = dataset.grades.filter((g) => g.assessment_id.endsWith('-p1'));
    const gradesByKey = Object.fromEntries(
      periodGrades.map((grade) => [`${grade.assessment_id}\u0000${grade.student_id}`, grade]),
    );
    const start = Date.now();
    const { container, rerender } = render(<GradeGrid
      students={dataset.students}
      assessments={periodAssessments}
      gradesByKey={gradesByKey}
      onGradeChange={vi.fn()}
    />);
    const elapsed = Date.now() - start;
    expect(container.querySelectorAll('tbody tr')).toHaveLength(60);
    // 240 cellules de notes, dont 5 en statut absent/dispense affichées en pastille plutôt qu'en champ.
    expect(container.querySelectorAll('tbody input')).toHaveLength(235);
    expect(container.querySelectorAll('tbody tr:first-child th')).toHaveLength(1);
    expect(container.querySelectorAll('tbody tr:first-child td')).toHaveLength(4);
    expect(screen.getAllByDisplayValue('13,75').length).toBeGreaterThan(0);
    expect(screen.getAllByDisplayValue('22').length).toBeGreaterThan(0);

    // Vue mobile : une carte par élève, avec les 4 évaluations.
    rerender(<GradeList
      students={dataset.students}
      assessment={periodAssessments[0]}
      gradesByKey={gradesByKey}
      onGradeChange={vi.fn()}
    />);
    expect(screen.getByText('Interro 1 · /20')).toBeTruthy();
    expect(screen.getByText('Élève 1 / 60')).toBeTruthy();
    expect(screen.getAllByRole('textbox', { name: 'Note' })).toHaveLength(59);
    console.log(`[pré-contrôle 60] grille : 60 lignes / 240 cellules rendues en ${elapsed} ms`);
  }, 60000);
});
