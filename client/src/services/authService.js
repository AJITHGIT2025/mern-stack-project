import api from './api';

export const authService = {
  register: async (formData) => {
    const { data } = await api.post('/auth/register', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
  login: async (payload) => {
    const { data } = await api.post('/auth/login', payload);
    return data;
  },
  adminLogin: async (payload) => {
    const { data } = await api.post('/auth/login', { ...payload, requireAdmin: true });
    return data;
  },
  logout: async () => {
    const { data } = await api.post('/auth/logout');
    return data;
  },
  getMe: async () => {
    const { data } = await api.get('/auth/me');
    return data;
  },
  forgotPassword: async (email) => {
    const { data } = await api.post('/auth/forgot-password', { email });
    return data;
  },
  verifyResetCode: async (email, code) => {
    const { data } = await api.post('/auth/verify-reset-code', { email, code });
    return data;
  },
  resetPassword: async ({ email, code, newPassword }) => {
    const { data } = await api.post('/auth/reset-password', { email, code, newPassword });
    return data;
  },
};
