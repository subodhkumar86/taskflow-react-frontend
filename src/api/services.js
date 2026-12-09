import { laravelClient, djangoClient } from './client';

export const authApi = {
  login: async (email, password) => {
    const { data } = await laravelClient.post('/auth/login', { email, password });
    return data;
  },
  register: async (payload) => {
    const { data } = await laravelClient.post('/auth/register', payload);
    return data;
  },
  me: async () => {
    const { data } = await laravelClient.get('/auth/me');
    return data;
  },
  logout: async () => {
    const { data } = await laravelClient.post('/auth/logout');
    return data;
  },
};

export const projectApi = {
  list: async () => {
    const { data } = await laravelClient.get('/projects');
    return data;
  },
  get: async (projectId) => {
    const { data } = await laravelClient.get(`/projects/${projectId}`);
    return data;
  },
  create: async (payload) => {
    const { data } = await laravelClient.post('/projects', payload);
    return data;
  },
  update: async (projectId, payload) => {
    const { data } = await laravelClient.put(`/projects/${projectId}`, payload);
    return data;
  },
  remove: async (projectId) => {
    const { data } = await laravelClient.delete(`/projects/${projectId}`);
    return data;
  },
};

export const taskApi = {
  listAll: async (params = {}) => {
    const { data } = await laravelClient.get('/tasks', { params });
    return data;
  },
  listMine: async (params = {}) => {
    const { data } = await laravelClient.get('/tasks/my', { params });
    return data;
  },
  listUsers: async () => {
    const { data } = await laravelClient.get('/users');
    return data;
  },
  create: async (payload) => {
    const { data } = await laravelClient.post('/tasks', payload);
    return data;
  },
  update: async (taskId, payload) => {
    const { data } = await laravelClient.put(`/tasks/${taskId}`, payload);
    return data;
  },
  updateStatus: async (taskId, status) => {
    const { data } = await laravelClient.patch(`/tasks/${taskId}/status`, { status });
    return data;
  },
  closeOverdue: async (taskId) => {
    const { data } = await laravelClient.post(`/tasks/${taskId}/close-overdue`);
    return data;
  },
  syncOverdue: async () => {
    const { data } = await laravelClient.post('/tasks/sync-overdue');
    return data;
  },
  remove: async (taskId) => {
    const { data } = await laravelClient.delete(`/tasks/${taskId}`);
    return data;
  },
  djangoListOverdue: async () => {
    const { data } = await djangoClient.get('/overdue/tasks/');
    return data;
  },
  djangoSyncOverdue: async () => {
    const { data } = await djangoClient.post('/overdue/sync/');
    return data;
  },
  djangoCloseOverdue: async (taskId) => {
    const { data } = await djangoClient.post(`/overdue/tasks/${taskId}/close/`);
    return data;
  },
};
