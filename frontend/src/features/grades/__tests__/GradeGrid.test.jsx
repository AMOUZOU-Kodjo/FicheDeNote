// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GRADE_STATUSES } from '../../../domain/index.js';
import { GradeGrid } from '../GradeGrid.jsx';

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
});
