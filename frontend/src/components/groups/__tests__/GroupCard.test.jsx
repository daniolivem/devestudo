import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import GroupCard from '../GroupCard';

const group = {
  id: 'g1',
  title: 'Estudos React',
  description: 'Grupo de estudos',
  technology: 'React',
  level: 'Iniciante',
  availability: 'Seg-Sex noite',
  members: [],
  membersCount: 0,
  tags: ['React'],
  creatorId: 'outro',
  status: 'ACTIVE',
  time: 'Seg-Sex noite',
};

describe('GroupCard', () => {
  it('dispara a solicitação de entrada', async () => {
    const user = userEvent.setup();
    const onRequest = vi.fn();
    render(<GroupCard group={group} currentUserId="u1" onRequest={onRequest} />);

    await user.click(screen.getByRole('button', { name: 'Solicitar entrada' }));

    expect(onRequest).toHaveBeenCalledWith(group);
  });

  it('bloqueia novas ações enquanto a requisição está em andamento', () => {
    render(<GroupCard group={group} currentUserId="u1" busy onRequest={() => {}} />);

    expect(screen.getByRole('article')).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('button', { name: 'Processando...' })).toBeDisabled();
  });

  it('oferece saída para quem já é membro aprovado', () => {
    render(
      <GroupCard
        group={{ ...group, members: [{ id: 'm1', userId: 'u1', status: 'APPROVED' }], membersCount: 1 }}
        currentUserId="u1"
        onLeave={() => {}}
      />,
    );

    expect(screen.getByRole('button', { name: 'Sair do grupo' })).toBeEnabled();
  });

  it('abre o gerenciamento do grupo para seu criador mentor', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    const ownedGroup = { ...group, creatorId: 'u1' };

    render(
      <GroupCard
        group={ownedGroup}
        isMentor
        currentUserId="u1"
        onOpen={onOpen}
        onEdit={() => {}}
        onDelete={() => {}}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Gerenciar' }));

    expect(onOpen).toHaveBeenCalledWith(ownedGroup);
  });
});
