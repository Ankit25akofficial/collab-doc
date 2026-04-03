import api from './api';

export const messageService = {
  getMessages: async (workspaceId, page = 1) => {
    const res = await api.get(`/messages/${workspaceId}?page=${page}`);
    return res.data;
  },

  getDirectMessages: async (workspaceId, userId) => {
    const res = await api.get(`/messages/${workspaceId}/dm/${userId}`);
    return res.data;
  },

  markAsRead: async (messageId) => {
    const res = await api.patch(`/messages/${messageId}/read`);
    return res.data;
  },
};
