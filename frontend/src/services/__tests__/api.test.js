import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import MockAdapter from 'axios-mock-adapter';
import api from '../api';
import { getErrorMessage, normalizeApiError } from '../errors';

let mock;

beforeEach(() => {
  mock = new MockAdapter(api);
  window.localStorage.clear();
});

afterEach(() => {
  mock.restore();
});

describe('api interceptor', () => {
  it('mantém a mensagem enviada pelo backend em erros 400', async () => {
    mock.onGet('/validacao').reply(400, { message: 'Senha inválida' });

    const error = await api.get('/validacao').catch((err) => err);

    expect(error.message).toBe('Senha inválida');
    expect(getErrorMessage(error)).toBe('Senha inválida');
  });

  it('traduz erro 500 sem mensagem do backend', async () => {
    mock.onGet('/falha').reply(500, {});

    const error = await api.get('/falha').catch((err) => err);

    expect(error.message).toBe('Erro interno do servidor. Tente novamente em instantes.');
  });

  it('explica falha de conexão quando não há resposta', async () => {
    mock.onGet('/offline').networkError();

    const error = await api.get('/offline').catch((err) => err);

    expect(error.message).toContain('Não foi possível conectar ao servidor');
  });

  it('limpa a sessão e dispara auth:unauthorized em 401', async () => {
    window.localStorage.setItem('token', 'token-antigo');
    window.localStorage.setItem('user', '{"id":"1"}');
    const onUnauthorized = vi.fn();
    window.addEventListener('auth:unauthorized', onUnauthorized);
    mock.onGet('/protegido').reply(401, { message: 'Token expirado' });

    await api.get('/protegido').catch(() => {});

    expect(window.localStorage.getItem('token')).toBeNull();
    expect(window.localStorage.getItem('user')).toBeNull();
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
    window.removeEventListener('auth:unauthorized', onUnauthorized);
  });
});

describe('normalizeApiError', () => {
  it('trata erro sem resposta como falha de conexão', () => {
    expect(normalizeApiError({}).message).toContain('Não foi possível conectar ao servidor');
    expect(getErrorMessage()).toBe('Não foi possível concluir a operação.');
  });
});
