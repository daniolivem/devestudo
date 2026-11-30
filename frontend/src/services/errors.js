const DEFAULT_MESSAGE = 'Não foi possível concluir a operação.';

/**
 * Normaliza um erro do Axios para que a UI sempre tenha uma mensagem útil.
 * Mantém a mensagem do backend quando existe e cobre falhas de rede e 5xx.
 */
export function normalizeApiError(error) {
  if (!error) return error;

  const status = error.response?.status;
  const serverMessage = error.response?.data?.message || error.response?.data?.error;

  if (serverMessage) {
    error.message = serverMessage;
  }

  if (!error.response) {
    error.message = 'Não foi possível conectar ao servidor. Verifique se o backend está rodando.';
  } else if (status >= 500 && !serverMessage) {
    error.message = 'Erro interno do servidor. Tente novamente em instantes.';
  }

  if (status === 401 && typeof window !== 'undefined') {
    window.localStorage.removeItem('token');
    window.localStorage.removeItem('user');
    window.dispatchEvent(new Event('auth:unauthorized'));
  }

  return error;
}

export function getErrorMessage(error) {
  return error?.response?.data?.message || error?.response?.data?.error || error?.message || DEFAULT_MESSAGE;
}
