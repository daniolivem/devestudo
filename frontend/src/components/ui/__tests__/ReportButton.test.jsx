import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ReportButton from '../ReportButton';
import { createReport } from '../../../services/adminService';

vi.mock('../../../services/adminService', () => ({ createReport: vi.fn() }));

describe('ReportButton', () => {
  beforeEach(() => vi.clearAllMocks());

  it('submits the selected target and reason and confirms success', async () => {
    const user = userEvent.setup();
    createReport.mockResolvedValue({});
    render(<ReportButton targetType="THREAD" targetId="thread-1" />);

    await user.click(screen.getByRole('button', { name: 'Denunciar' }));
    expect(screen.getByRole('dialog', { name: 'Denunciar conteúdo' })).toBeInTheDocument();
    await user.type(screen.getByLabelText('Motivo da denúncia'), 'Este conteúdo viola as regras.');
    await user.click(screen.getByRole('button', { name: 'Enviar denúncia' }));

    expect(createReport).toHaveBeenCalledWith({
      targetType: 'THREAD',
      targetId: 'thread-1',
      reason: 'Este conteúdo viola as regras.',
    });
    expect(await screen.findByRole('status')).toHaveTextContent('Denúncia enviada para análise.');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('closes the popup without sending when canceled', async () => {
    const user = userEvent.setup();
    render(<ReportButton targetType="THREAD" targetId="thread-1" />);

    await user.click(screen.getByRole('button', { name: 'Denunciar' }));
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(createReport).not.toHaveBeenCalled();
  });
});
