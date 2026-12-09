import { laravelClient, djangoClient } from './client';

const cache = new Map();

export const dataCache = {
  get: (key) => cache.get(key),
  set: (key, value) => cache.set(key, value),
  invalidate: (prefix) => {
    if (!prefix) {
      cache.clear();
      return;
    }
    for (const key of cache.keys()) {
      if (key.startsWith(prefix)) {
        cache.delete(key);
      }
    }
  },
};

export const authApi = {
  login: async (email, password) => {
    dataCache.invalidate();
    const { data } = await laravelClient.post('/auth/login', { email, password });
    return data;
  },
  register: async (payload) => {
    dataCache.invalidate();
    const { data } = await laravelClient.post('/auth/register', payload);
    return data;
  },
  me: async () => {
    const { data } = await laravelClient.get('/auth/me');
    return data;
  },
  logout: async () => {
    dataCache.invalidate();
    const { data } = await laravelClient.post('/auth/logout');
    return data;
  },
};

export const projectApi = {
  list: async () => {
    const { data } = await laravelClient.get('/projects');
    dataCache.set('projects:list', data.data || []);
    return data;
  },
  get: async (projectId) => {
    const { data } = await laravelClient.get(`/projects/${projectId}`);
    dataCache.set(`projects:${projectId}`, data.data);
    return data;
  },
  create: async (payload) => {
    const { data } = await laravelClient.post('/projects', payload);
    dataCache.invalidate('projects:');
    return data;
  },
  update: async (projectId, payload) => {
    const { data } = await laravelClient.put(`/projects/${projectId}`, payload);
    dataCache.invalidate('projects:');
    return data;
  },
  remove: async (projectId) => {
    const { data } = await laravelClient.delete(`/projects/${projectId}`);
    dataCache.invalidate('projects:');
    dataCache.invalidate('tasks:');
    return data;
  },
};

export const taskApi = {
  listAll: async (params = {}) => {
    const { data } = await laravelClient.get('/tasks', { params });
    if (Object.keys(params).length === 0) {
      dataCache.set('tasks:all', data.data || []);
    }
    return data;
  },
  listMine: async (params = {}) => {
    const { data } = await laravelClient.get('/tasks/my', { params });
    if (Object.keys(params).length === 0) {
      dataCache.set('tasks:mine', data.data || []);
    }
    return data;
  },
  listUsers: async (force = false) => {
    const cached = dataCache.get('users:list');
    if (cached && !force) {
      return { success: true, data: cached };
    }
    const { data } = await laravelClient.get('/users');
    dataCache.set('users:list', data.data || []);
    return data;
  },
  create: async (payload) => {
    const { data } = await laravelClient.post('/tasks', payload);
    dataCache.invalidate('projects:');
    dataCache.invalidate('tasks:');
    return data;
  },
  update: async (taskId, payload) => {
    const { data } = await laravelClient.put(`/tasks/${taskId}`, payload);
    dataCache.invalidate('projects:');
    dataCache.invalidate('tasks:');
    return data;
  },
  updateStatus: async (taskId, status) => {
    const { data } = await laravelClient.patch(`/tasks/${taskId}/status`, { status });
    dataCache.invalidate('projects:');
    dataCache.invalidate('tasks:');
    return data;
  },
  closeOverdue: async (taskId) => {
    const { data } = await laravelClient.post(`/tasks/${taskId}/close-overdue`);
    dataCache.invalidate('projects:');
    dataCache.invalidate('tasks:');
    return data;
  },
  syncOverdue: async () => {
    const { data } = await laravelClient.post('/tasks/sync-overdue');
    dataCache.invalidate('projects:');
    dataCache.invalidate('tasks:');
    return data;
  },
  remove: async (taskId) => {
    const { data } = await laravelClient.delete(`/tasks/${taskId}`);
    dataCache.invalidate('projects:');
    dataCache.invalidate('tasks:');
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
