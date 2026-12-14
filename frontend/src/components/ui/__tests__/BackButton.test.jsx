import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import BackButton from '../BackButton';

describe('BackButton', () => {
  it('renders only the arrow while keeping an accessible label', () => {
    render(<BackButton label="Voltar ao fórum" onClick={vi.fn()} />);

    const button = screen.getByRole('button', { name: 'Voltar ao fórum' });
    expect(button.textContent).toBe('');
    expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('activates the supplied back action', () => {
    const onClick = vi.fn();
    render(<BackButton onClick={onClick} />);

    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }));

    expect(onClick).toHaveBeenCalledOnce();
  });
});
