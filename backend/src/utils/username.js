const USERNAME_PATTERN = /^[a-z0-9][a-z0-9._-]{2,29}$/;
const fail = (message) => Object.assign(new Error(message), { statusCode: 400 });

export function normalizeUsername(value) {
    if (typeof value !== 'string') {
        throw fail('Nome de usuário é obrigatório');
    }

    const username = value.trim().toLowerCase();

    if (!USERNAME_PATTERN.test(username)) {
        throw fail('Nome de usuário deve ter de 3 a 30 caracteres: letras, números, ponto, hífen ou sublinhado');
    }

    return username;
}
