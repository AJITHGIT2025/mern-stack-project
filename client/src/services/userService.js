import api from './api';

export const userService = {
  searchUsers: async (query = '') => {
    const { data } = await api.get('/users', { params: { search: query } });
    return data;
  },
  getUserById: async (id) => {
    const { data } = await api.get(`/users/${id}`);
    return data;
  },
  updateProfile: async (payload) => {
    const isFormData = payload instanceof FormData;
    const { data } = await api.put('/users/profile', payload, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
    });
    return data;
  },
  changePassword: async (payload) => {
    const { data } = await api.put('/users/password', payload);
    return data;
  },
  toggleBlockUser: async (id) => {
    const { data } = await api.put(`/users/block/${id}`);
    return data;
  },
};
