import api from './api';

export const conversationService = {
  getConversations: async (params = {}) => {
    const { data } = await api.get('/conversations', { params });
    return data;
  },
  createOrGetDirect: async (userId) => {
    const { data } = await api.post('/conversations', { userId });
    return data;
  },
  createGroup: async (formData) => {
    const { data } = await api.post('/conversations/group', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
  updateConversation: async (id, payload) => {
    const isFormData = payload instanceof FormData;
    const { data } = await api.put(`/conversations/${id}`, payload, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
    });
    return data;
  },
  deleteConversation: async (id) => {
    const { data } = await api.delete(`/conversations/${id}`);
    return data;
  },
  togglePin: async (id) => {
    const { data } = await api.put(`/conversations/${id}/pin`);
    return data;
  },
  toggleArchive: async (id) => {
    const { data } = await api.put(`/conversations/${id}/archive`);
    return data;
  },
  addMember: async (id, userId) => {
    const { data } = await api.put(`/conversations/${id}/members/add`, { userId });
    return data;
  },
  removeMember: async (id, userId) => {
    const { data } = await api.put(`/conversations/${id}/members/remove`, { userId });
    return data;
  },
};
