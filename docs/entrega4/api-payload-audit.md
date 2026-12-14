# Entrega 4 — Auditoria de payloads e integração

Documento de apoio da Sprint 4 (13/10/2026 – 30/11/2026). Cobre o contrato
real usado pelo frontend, as normalizações aplicadas e os status esperados de
cada rota.

## 1. Base da integração

| Item | Implementação |
|---|---|
| Cliente HTTP | `src/services/api.js` (Axios) |
| URL base | `VITE_API_URL` (padrão `http://localhost:3000/api`) |
| Autenticação | `Authorization: Bearer <token>` via interceptor de requisição |
| Erros | `src/services/errors.js` (`normalizeApiError` / `getErrorMessage`) |
| 401 | Remove `token`/`user` do `localStorage` e dispara `auth:unauthorized` |
| Rede / 5xx | Mensagem amigável quando o backend não envia `message` |
| CORS | Backend libera `localhost:5173`, `127.0.0.1:5173` e `CORS_ORIGINS` |

## 2. Contratos por serviço

### Autenticação — `api` direto nas páginas

| Chamada | Rota | Request | Response | Tratamento |
|---|---|---|---|---|
| Login | `POST /auth/login` | `{ email, password }` | `{ token, user }` | Salva sessão; erro exibido via `getErrorMessage` |
| Cadastro | `POST /auth/register` | `{ name, email, password, confirmPassword, role }` | `201 { message, user }` | Mensagem de sucesso no redirecionamento |
| Sessão | `GET /auth/me` | — | `{ user }` | `useAuthSession` sincroniza `localStorage` |

Status: `200` login/me, `201` cadastro, `400` validação, `401` credenciais,
`409` e-mail duplicado. Usuário bloqueado recebe `403` nas rotas protegidas
(middleware de autenticação).

### Categorias — `categoryService.js`

| Chamada | Rota | Response | Normalização |
|---|---|---|---|
| `listCategories` | `GET /categories` | `Category[]` | Garante array |
| `createCategory` | `POST /categories` | `201 { message, category }` | Devolve `.data` |
| `updateCategory` | `PUT /categories/:id` | `{ message, category }` | Devolve `.data` |
| `deleteCategory` | `DELETE /categories/:id` | `{ message }` | Devolve `.data` |

Status: `200`, `201`, `400`, `401`, `403`, `404`, `409`.

### Grupos — `groupService.js`

| Chamada | Rota | Response | Normalização |
|---|---|---|---|
| `listGroups` | `GET /groups` | `Group[]` | `normalizeGroup` |
| `createGroup` | `POST /groups` | `201 { group }` | `normalizeGroup` no consumidor |
| `updateGroup` | `PUT /groups/:id` | `{ group }` | `normalizeGroup` no consumidor |
| `joinGroup` | `POST /groups/participar` | `201 { membership, group }` | `normalizeGroup` via refresh |
| `approveGroupMember` | `PATCH /groups/aprovar` | `{ membership }` | — |
| `removeGroupMember` | `POST /groups/remove` | `{ message }` | — |
| `leaveGroup` | `POST /groups/leave` | `{ message }` | — |

`normalizeGroup` garante:

- `members` apenas com `status === "APPROVED"`;
- `membersCount` derivado dos aprovados;
- `title` a partir de `name` (contrato antigo da UI);
- `tags` a partir de tecnologia + nível;
- `status` padrão `ACTIVE`.

Status: `200`, `201`, `400`, `401`, `403`, `404`, `409` (já participa).

### Fórum — `forumService.js`

| Chamada | Rota | Response | Normalização |
|---|---|---|---|
| `listTopics` | `GET /threads` | `{ items, total, page, limit, totalPages }` | `normalizeTopicList` |
| `getTopicDetails` | `GET /threads/:id` | `Thread + replies` | `normalizeTopic` + `normalizeReply` |
| `createTopic` | `POST /threads` | `201 Thread` | `normalizeTopic` |
| `updateTopic` | `PATCH /threads/:id` | `Thread` | `normalizeTopic` |
| `createReply` | `POST /threads/:id/replies` | `201 Reply` | `normalizeReply` |
| `voteOnThread` | `PUT /threads/:id/vote` | `{ message, votes }` | — |
| `unvoteThread` | `DELETE /threads/:id/vote` | `{ message, votes }` | — |
| `voteOnReply` | `PUT /replies/:id/vote` | `{ message, votes }` | — |
| `unvoteReply` | `DELETE /replies/:id/vote` | `{ message, votes }` | — |
| `deleteReply` | `DELETE /replies/:id` | `{ message }` | — |
| `deleteTopic` | `DELETE /threads/:id` | `{ message }` | — |
| `createReply` (compat) | `POST /reply` | `201 Reply` | — |
| `vote` (compat) | `POST /vote` | `{ message, votes }` | — |

Correções aplicadas nesta entrega:

1. `listTopics` aceitava `items`, `threads` ou `data` espalhados pelo hook;
   agora o serviço devolve sempre `{ items, total }`.
2. `tags` podem vir como string ou `{ name }`; `normalizeTag` unifica.
3. Contagem de votos pode vir como `votes`, `votesCount` ou `_count`;
   `normalizeTopic`/`normalizeReply` unificam.

Status: `200`, `201`, `400` (título/conteúdo/limites), `401`, `403`,
`404`, `409`.

### Mentorias — `mentorshipService.js`

| Chamada | Rota | Response | Normalização |
|---|---|---|---|
| `listMentors` | `GET /mentors` | `Mentor[]` | `normalizeMentor` |
| `listMentorships` | `GET /mentorships` | `Mentorship[]` | `normalizeMentorship` |
| `createMentorship` | `POST /mentorships` | `201 { mentorship }` | — |
| `updateMentorshipStatus` | `PATCH /mentorships/:id/status` | `{ mentorship }` | — |
| `evaluateMentorship` | `POST /mentorias/avaliar` | `{ mentorship }` | — |

Status: `200`, `201`, `400`, `401`, `403`, `404`, `409` (solicitação ativa).

### Usuários e perfil

| Chamada | Rota | Perfil | Response |
|---|---|---|---|
| `listUsers` | `GET /users` | ADMIN | `User[]` |
| `createUser` | `POST /users` | ADMIN | `201 { user }` |
| `updateUser` | `PUT /users/:id` | ADMIN | `{ user }` |
| `deleteUser` | `DELETE /users/:id` | ADMIN | `{ message }` |
| `GET /profile` | perfil próprio | autenticado | `{ user }` |
| `PUT /profile` | perfil próprio | autenticado | `{ user }` |
| `PUT /profile/password` | troca de senha | autenticado | `{ message }` |

Status: `200`, `201`, `400`, `401`, `403`, `404`, `409`.

## 3. Matriz de status por cenário

| Cenário | Status esperado | Origem |
|---|---|---|
| Listagem/consulta | `200` | controllers |
| Criação | `201` | auth, grupos, fórum, mentorias, usuários |
| Payload inválido | `400` | serviços + middleware central |
| Token ausente/inválido | `401` | `auth.middleware` |
| Role sem permissão | `403` | `authorizeRoles` / serviços |
| Recurso inexistente | `404` | serviços |
| Conflito (e-mail, categoria, participação) | `409` | serviços |
| Erro inesperado | `500` | middleware central |
| Rota inexistente | `404` | `app.js` |

## 4. Como validar

```sh
# backend
cd backend && npm run dev

# frontend
cd frontend && npm run dev
```

- Coleção Postman: `docs/postman/DeVestudo.postman_collection.json`
- Ambiente: `docs/postman/DeVestudo.postman_environment.json`
- Testes automatizados do frontend: `cd frontend && npm test`

### CORS

```sh
curl -i -X OPTIONS http://localhost:3000/api/groups \
  -H "Origin: http://localhost:5173" \
  -H "Access-Control-Request-Method: GET"
```

Resposta esperada: `204` com `Access-Control-Allow-Origin: http://localhost:5173`.
Origens não configuradas não recebem o cabeçalho; o backend continua funcionando
para chamadas sem `Origin` (health checks).
