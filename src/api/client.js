import axios from 'axios';

export const LARAVEL_API_URL =
  import.meta.env.VITE_LARAVEL_API_URL || 'http://localhost:8000/api';

export const DJANGO_API_URL =
  import.meta.env.VITE_DJANGO_API_URL || 'http://localhost:8001/api';

const TOKEN_STORAGE_KEY = 'taskflow_auth_token';
const USER_STORAGE_KEY = 'taskflow_auth_user';

export const tokenStorage = {
  getToken: () => localStorage.getItem(TOKEN_STORAGE_KEY),
  setToken: (token) => localStorage.setItem(TOKEN_STORAGE_KEY, token),
  getUser: () => {
    try {
      const raw = localStorage.getItem(USER_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  setUser: (user) => localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user)),
  clear: () => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
  },
};

function createClient(baseURL) {
  const client = axios.create({
    baseURL,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
  });

  client.interceptors.request.use((config) => {
    const token = tokenStorage.getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  client.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error.response?.status === 401 && window.location.pathname !== '/login') {
        tokenStorage.clear();
        window.location.href = '/login';
      }
      return Promise.reject(error);
    }
  );

  return client;
}

export const laravelClient = createClient(LARAVEL_API_URL);
export const djangoClient = createClient(DJANGO_API_URL);

export function extractErrorMessage(error, fallback = 'Something went wrong.') {
  const data = error?.response?.data;
  if (!data) {
    return error?.message || fallback;
  }
  if (data.errors && typeof data.errors === 'object') {
    const firstKey = Object.keys(data.errors)[0];
    const firstErr = data.errors[firstKey];
    if (Array.isArray(firstErr) && firstErr.length > 0) {
      return firstErr[0];
    }
  }
  return data.message || fallback;
}
