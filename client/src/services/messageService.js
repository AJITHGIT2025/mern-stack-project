import api from './api';

export const messageService = {
  getMessages: async (conversationId, params = {}) => {
    const { data } = await api.get(`/messages/${conversationId}`, { params });
    return data;
  },
  sendMessage: async (payload) => {
    const isFormData = payload instanceof FormData;
    const { data } = await api.post('/messages', payload, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
    });
    return data;
  },
  editMessage: async (id, content) => {
    const { data } = await api.put(`/messages/${id}`, { content });
    return data;
  },
  deleteMessage: async (id, mode = 'everyone') => {
    const { data } = await api.delete(`/messages/${id}`, { params: { mode } });
    return data;
  },
  reactMessage: async (id, emoji) => {
    const { data } = await api.put(`/messages/${id}/react`, { emoji });
    return data;
  },
  markConversationRead: async (conversationId) => {
    const { data } = await api.put(`/messages/${conversationId}/read`);
    return data;
  },
};
