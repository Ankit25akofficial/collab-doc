import api from './api';

export const documentService = {
  getDocuments: async (workspaceId) => {
    const res = await api.get(`/documents/workspace/${workspaceId}`);
    return res.data.documents;
  },

  getDocument: async (id) => {
    const res = await api.get(`/documents/${id}`);
    return res.data.document;
  },

  createDocument: async (workspaceId, title, emoji = '📄') => {
    const res = await api.post('/documents', { workspaceId, title, emoji });
    return res.data.document;
  },

  updateDocument: async (id, data) => {
    const res = await api.patch(`/documents/${id}`, data);
    return res.data.document;
  },

  deleteDocument: async (id) => {
    const res = await api.delete(`/documents/${id}`);
    return res.data;
  },

  getVersions: async (id) => {
    const res = await api.get(`/documents/${id}/versions`);
    return res.data.versions;
  },
};
