import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import VoteButton from '../VoteButton';

describe('VoteButton', () => {
  it('uses a compact visual control with an accessible vote label', () => {
    render(<VoteButton count={3} label="Votar no tópico" onClick={vi.fn()} />);

    const button = screen.getByRole('button', { name: 'Votar no tópico. 3 votos' });
    expect(button.textContent).toBe('3');
    expect(button).toHaveAttribute('aria-pressed', 'false');
  });

  it('shows the active state and exposes the remove action accessibly', () => {
    render(<VoteButton count={1} hasVoted onClick={vi.fn()} />);

    const button = screen.getByRole('button', { name: 'Remover voto. 1 voto' });
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(button).toHaveAttribute('title', 'Remover voto');
    expect(button.textContent).toBe('1');
  });

  it('calls the vote action when clicked', () => {
    const onClick = vi.fn();
    render(<VoteButton onClick={onClick} />);

    fireEvent.click(screen.getByRole('button', { name: 'Votar. 0 votos' }));

    expect(onClick).toHaveBeenCalledOnce();
  });
});
