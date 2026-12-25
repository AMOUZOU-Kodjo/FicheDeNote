// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GradeGrid } from '../GradeGrid.jsx';

describe('suppression d’une évaluation depuis la grille', () => {
  const students = [{ id: 's1', last_name: 'Doe', first_names: 'Jean' }];
  const assessments = [{ id: 'a1', label: 'Interro 1', max_score: 20 }];

  it('propose un bouton de suppression par colonne d’évaluation', () => {
    const onDeleteAssessment = vi.fn();
    render(<GradeGrid
      students={students}
      assessments={assessments}
      gradesByKey={{}}
      onGradeChange={vi.fn()}
      onDeleteAssessment={onDeleteAssessment}
    />);
    fireEvent.click(screen.getByLabelText('Supprimer l’évaluation Interro 1'));
    expect(onDeleteAssessment).toHaveBeenCalledWith(assessments[0]);
  });

  it('désactive la suppression lorsque la période est clôturée', () => {
    render(<GradeGrid
      students={students}
      assessments={assessments}
      gradesByKey={{}}
      onGradeChange={vi.fn()}
      onDeleteAssessment={vi.fn()}
      disabled
    />);
    expect(screen.getByLabelText('Supprimer l’évaluation Interro 1').disabled).toBe(true);
  });
});
