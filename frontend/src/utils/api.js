import axios from 'axios';

const envBase = import.meta.env.VITE_API_BASE_URL?.trim();

let baseURL = '/api';
if (envBase) {
  const clean = envBase.replace(/\/+$/, '');
  baseURL = /\/api$/i.test(clean) ? clean : `${clean}/api`;
}

const api = axios.create({ baseURL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;
