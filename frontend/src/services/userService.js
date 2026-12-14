import api from './api';

export const userRoles = [
  { value: "STUDENT", label: "Aluno" },
  { value: "MENTOR", label: "Mentor" },
  { value: "ADMIN", label: "Admin" },
];

export function normalizeUser(user = {}) {
  return {
    id: user.id,
    name: user.name || "Usuário",
    username: user.username || "",
    photo: user.photo || "",
    email: user.email || "",
    role: user.role || "STUDENT",
    isBlocked: Boolean(user.isBlocked),
    status: user.isBlocked ? "Bloqueado" : "Ativo",
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export const listUsers = async (params) => {
  const { data } = await api.get('/users', params ? { params } : undefined);
  if (Array.isArray(data)) return data.map(normalizeUser);
  return {
    ...data,
    items: (Array.isArray(data?.items) ? data.items : []).map(normalizeUser),
  };
};

export const createUser = async (payload) => (await api.post('/users', payload)).data;
export const updateUser = async (id, payload) => (await api.put(`/users/${id}`, payload)).data;
export const deleteUser = async (id) => (await api.delete(`/users/${id}`)).data;

export function getRoleLabel(role) {
  return userRoles.find((item) => item.value === role)?.label || role;
}

export { getErrorMessage } from './errors';
