// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SyncBadge } from '../SyncBadge.jsx';

describe('SyncBadge', () => {
  it('propose un bouton vers les conflits lorsque des arbitrages sont nécessaires', () => {
    const onShowConflicts = vi.fn();
    render(<SyncBadge pendingCount={0} conflictCount={3} onShowConflicts={onShowConflicts} />);
    fireEvent.click(screen.getByRole('button', { name: /3 conflits · Résoudre/ }));
    expect(onShowConflicts).toHaveBeenCalledOnce();
  });

  it('affiche les changements en attente et les erreurs de synchronisation', () => {
    render(<SyncBadge pendingCount={2} rejectedCount={1} error="network_error" />);
    expect(screen.getByText('2 à envoyer')).toBeTruthy();
    expect(screen.getByText('1 refusé')).toBeTruthy();
    expect(screen.getByText('Erreur de synchro')).toBeTruthy();
  });
});
