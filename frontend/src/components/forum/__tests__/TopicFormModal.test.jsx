import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TopicFormModal from '../TopicFormModal';

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function renderModal(props = {}) {
  return render(
    <TopicFormModal
      title="Criar novo fórum"
      subtitle="Informe os dados iniciais do tópico"
      submitLabel="Criar fórum"
      tags={['React', 'Node.js']}
      onClose={() => {}}
      onSubmit={() => Promise.resolve()}
      {...props}
    />,
  );
}

async function fillForm(user) {
  await user.type(screen.getByPlaceholderText('Ex: Como estudar React Hooks?'), 'Como testar React?');
  await user.type(screen.getByPlaceholderText('Descreva sua dúvida ou discussão...'), 'Quero aprender testes.');
}

describe('TopicFormModal', () => {
  it('mostra estado de envio e bloqueia duplo clique', async () => {
    const user = userEvent.setup();
    const pending = deferred();
    const onSubmit = vi.fn(() => pending.promise);
    renderModal({ onSubmit });
    await fillForm(user);

    await user.click(screen.getByRole('button', { name: 'Criar fórum' }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Enviando...' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();

    fireEvent.submit(screen.getByRole('button', { name: 'Enviando...' }).closest('form'));
    expect(onSubmit).toHaveBeenCalledTimes(1);

    pending.resolve();
    expect(await screen.findByRole('button', { name: 'Criar fórum' })).toBeEnabled();
  });

  it('exibe o erro devolvido pelo fluxo de criação', async () => {
    renderModal({ error: 'Título já cadastrado' });

    expect(screen.getByRole('alert')).toHaveTextContent('Título já cadastrado');
  });

  it('impede envio de título vazio mesmo sem validação nativa', async () => {
    const onSubmit = vi.fn();
    renderModal({ onSubmit });

    fireEvent.submit(screen.getByRole('button', { name: 'Criar fórum' }).closest('form'));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('Preencha título e conteúdo');
  });
});
