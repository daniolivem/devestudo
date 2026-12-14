# Sprint 4 — Checklists para o Trello (Lucas)

Material pronto para colar nos cartões do quadro. Sugestão de etiquetas:
`[UI]` para telas/estados e `[API]` para contrato/validação.

## 1. Implementar Instância Base com Axios — `[API]`

- [x] `baseURL` configurável por `VITE_API_URL`
- [x] Interceptor de requisição injeta `Bearer <token>`
- [x] Interceptor de resposta normaliza mensagem de erro
- [x] `401` limpa sessão e dispara `auth:unauthorized`
- [x] Falha de rede e `5xx` retornam mensagem amigável
- [x] Testes do interceptor (`api.test.js`)

Evidência: `frontend/src/services/api.js`, `frontend/src/services/errors.js`,
`npm test`.

## 2. Tratamento de Erros UI — `[UI]`

- [x] Toast/alert de sucesso e erro nos formulários
- [x] Alertas leem a mensagem/status da API (`getErrorMessage`)
- [x] Loader ao solicitar entrada em grupo (`GroupCard` + `actionLoading`)
- [x] Loader ao publicar/editar thread (`isSubmitting` + "Enviando...")
- [x] Loader no login, cadastro e login administrativo
- [x] Teste de erro de conexão no login

Evidência: `TopicFormModal.jsx`, `Login.jsx`, `AdminLogin.jsx`,
`GroupCard.jsx`, `Login.test.jsx`, `TopicFormModal.test.jsx`.

## 3. Testes (Frontend) — `[UI] [API]`

- [x] Vitest + Testing Library + jsdom configurados
- [x] Script `npm test` e `npm run test:watch`
- [x] Testes de interceptor (400/500/rede/401)
- [x] Testes de normalização (grupo, mentor, mentoria, usuário, fórum)
- [x] Teste de `isSubmitting` e duplo envio no formulário de thread
- [x] Testes de estado do cartão de grupo (entrar/sair/processando)
- [x] Teste de login (loading, erro e sucesso)
- [x] `npm test`, `npm run lint` e `npm run build` verdes

Observação: o checklist antigo deste cartão era da Sprint 2; substituir pelos
itens acima.

## 4. Auditar Payload do JSON de Resposta — `[API]`

- [x] Contrato documentado por serviço (rota, request, response, status)
- [x] `normalizeGroup` (membros aprovados, título, tags)
- [x] `normalizeMentor` / `normalizeMentorship`
- [x] `normalizeUser`
- [x] `normalizeTopic` / `normalizeReply` (tags e votos)
- [x] `listTopics` sempre devolve `{ items, total }`
- [x] Testes cobrindo envelopes alternativos

Evidência: `docs/entrega4/api-payload-audit.md`,
`frontend/src/services/__tests__/forumService.test.js`.

## 5. Testar Endpoints e Status Codes com o Postman — `[API]`

- [x] Collection versionada com 45 requisições em 8 pastas
- [x] Ambiente com `baseUrl`, tokens e IDs
- [x] Scripts de teste validam status esperado
- [x] Scripts salvam `token`, `groupId`, `threadId`, `replyId` etc.
- [x] Cobertura de `200`, `201`, `400`, `401`, `403`, `404`, `409`
- [x] Instruções de execução no README

Evidência: `docs/postman/DeVestudo.postman_collection.json`,
`docs/postman/DeVestudo.postman_environment.json`.

## 6. Implementar Estado de Carregamento (isSubmitting) — `[UI]`

- [x] `TopicFormModal` com `isSubmitting`, campos e botões desabilitados
- [x] Bloqueio de duplo envio no fórum
- [x] `isSubmitting` no login, login admin e cadastro
- [x] Trava de requisição concorrente em `useGroups`
- [x] `aria-busy` nos formulários e no cartão de grupo
- [x] Textos de progresso ("Enviando...", "Entrando...", "Processando...")

## 7. Escopo do README (Lucas — Frontend)

- [x] Login integrado a `POST /auth/login`
- [x] Cadastro integrado a `POST /auth/register`
- [x] Dashboard consumindo grupos, fórum, mentores e usuários
- [x] Navbar/Sidebar com sessão
- [x] Grupos integrados a `GET /groups`, `/groups/participar`, `/groups/leave`
- [x] CORS validado entre `5173` e `3000`
