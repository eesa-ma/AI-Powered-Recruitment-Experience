import { create } from 'zustand';
import api from '../utils/api';

const useAuthStore = create((set) => ({
  user: null,
  token: localStorage.getItem('token'),
  loading: false,
  error: null,

  setAuth: (user, token) => {
    localStorage.setItem('token', token);
    set({ user, token, error: null });
  },

  clearError: () => set({ error: null }),

  login: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.post('/auth/login', { email, password });
      localStorage.setItem('token', data.token);
      set({ user: data.user, token: data.token, loading: false, error: null });
      return data.user;
    } catch (err) {
      const msg = err?.response?.data?.error || 'Login failed';
      set({ loading: false, error: msg });
      throw err;
    }
  },

  register: async (name, email, password, role) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.post('/auth/register', { name, email, password, role });
      localStorage.setItem('token', data.token);
      set({ user: data.user, token: data.token, loading: false, error: null });
      return data.user;
    } catch (err) {
      const msg = err?.response?.data?.error || 'Registration failed';
      set({ loading: false, error: msg });
      throw err;
    }
  },

  fetchMe: async () => {
    const token = localStorage.getItem('token');
    if (!token) return null;

    set({ loading: true });
    try {
      const { data } = await api.get('/auth/me');
      set({ user: data.user, token, loading: false, error: null });
      return data.user;
    } catch {
      localStorage.removeItem('token');
      set({ user: null, token: null, loading: false });
      return null;
    }
  },

  logout: () => {
    localStorage.removeItem('token');
    set({ user: null, token: null, loading: false, error: null });
  },
}));

export default useAuthStore;
