# Frontend DevEstudo

Aplicação em React, JavaScript e CSS. Para iniciar o frontend:

```sh
npm install
cp .env.example .env
npm run dev
```

`VITE_API_URL` define a URL base da API, incluindo o prefixo `/api`. Se omitida,
o cliente usa `http://localhost:3000/api`.

O cliente Axios envia automaticamente o JWT armazenado em `localStorage` como
Bearer token. Respostas `401` encerram a sessão local; mensagens de validação
(`400`) e permissão (`403`) são preservadas para exibição pela interface.
Falhas de conexão e erros `5xx` sem mensagem do backend recebem um texto
amigável em `src/services/errors.js`.

O Swagger da API está disponível em `http://localhost:3000/api-docs`.

## Testes

```sh
npm test          # executa a suíte uma vez
npm run test:watch
```

A suíte usa Vitest, Testing Library e jsdom. Cobre:

- interceptores do Axios (`400`, `401`, `500`, falha de rede);
- normalização de payloads de grupos, mentorias, usuários e fórum;
- estado `isSubmitting` e bloqueio de duplo envio no formulário de thread;
- estados de carregamento/erro do login;
- ações de entrar/sair do grupo.

## Formulários assíncronos

Formulários usam `isSubmitting` para desabilitar campos e botões, evitando
envios duplicados. A mensagem de erro é exibida com `role="alert"`; o sucesso
usa `role="status"`.
