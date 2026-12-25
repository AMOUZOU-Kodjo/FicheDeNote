// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GRADE_STATUSES } from '../../../domain/index.js';
import { GradeCell } from '../GradeCell.jsx';

describe('GradeCell', () => {
  it('accepte la virgule et transmet la valeur saisie', () => {
    const onChange = vi.fn();
    render(<GradeCell grade={{ value: null, status: GRADE_STATUSES.PRESENT }} maxScore={20} onChange={onChange} />);
    fireEvent.change(screen.getByLabelText('Note'), { target: { value: '14,5' } });
    expect(onChange).toHaveBeenCalledWith({ value: '14,5', status: GRADE_STATUSES.PRESENT });
  });

  it('signale immédiatement une note hors barème (texte et aria-invalid)', () => {
    render(<GradeCell grade={{ value: 21, status: GRADE_STATUSES.PRESENT }} maxScore={20} onChange={vi.fn()} />);
    expect(screen.getByLabelText('Note').getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByRole('alert').textContent).toContain('Note entre 0 et 20');
  });

  it('permet de choisir une absence non justifiée ou justifiée depuis le menu de statut', () => {
    const onChange = vi.fn();
    render(<GradeCell grade={{ value: null, status: GRADE_STATUSES.PRESENT }} maxScore={20} onChange={onChange} />);
    fireEvent.click(screen.getByLabelText('Statut de la note'));
    fireEvent.click(screen.getByRole('menuitem', { name: /Absence non justifiée/ }));
    expect(onChange).toHaveBeenCalledWith({ value: null, status: GRADE_STATUSES.ABSENT_UNJUSTIFIED });
  });
});
