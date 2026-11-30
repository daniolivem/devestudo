import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import Login from '../Login';
import api from '../../../services/api';

vi.mock('../../../services/api', () => ({
  default: { post: vi.fn() },
}));

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/dashboard" element={<p>Painel do aluno</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

async function fillCredentials(user) {
  await user.type(screen.getByPlaceholderText('seu@email.com'), 'aluno@example.com');
  await user.type(screen.getByPlaceholderText('••••••••'), 'Senha1234');
}

describe('Login', () => {
  beforeEach(() => {
    api.post.mockReset();
    window.localStorage.clear();
  });

  it('mostra estado de envio, erro de conexão e libera o botão', async () => {
    const user = userEvent.setup();
    const pending = deferred();
    api.post.mockReturnValueOnce(pending.promise);
    renderLogin();
    await fillCredentials(user);

    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(api.post).toHaveBeenCalledWith('/auth/login', {
      email: 'aluno@example.com',
      password: 'Senha1234',
    });
    expect(screen.getByRole('button', { name: 'Entrando...' })).toBeDisabled();

    pending.reject(new Error('Não foi possível conectar ao servidor.'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível conectar ao servidor.');
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled();
  });

  it('salva a sessão e navega para o dashboard', async () => {
    const user = userEvent.setup();
    api.post.mockResolvedValueOnce({ data: { token: 'jwt-token', user: { id: 'u1', name: 'Aluno' } } });
    renderLogin();
    await fillCredentials(user);

    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByText('Painel do aluno')).toBeInTheDocument();
    expect(window.localStorage.getItem('token')).toBe('jwt-token');
    expect(window.localStorage.getItem('user')).toContain('"id":"u1"');
  });
});
