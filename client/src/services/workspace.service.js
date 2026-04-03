import api from './api';

export const workspaceService = {
  createWorkspace: async (data) => {
    const res = await api.post('/workspaces', data);
    return res.data.workspace;
  },

  getWorkspaces: async () => {
    const res = await api.get('/workspaces');
    return res.data.workspaces;
  },

  getWorkspace: async (id) => {
    const res = await api.get(`/workspaces/${id}`);
    return res.data;
  },

  updateWorkspace: async (id, data) => {
    const res = await api.patch(`/workspaces/${id}`, data);
    return res.data.workspace;
  },

  deleteWorkspace: async (id) => {
    const res = await api.delete(`/workspaces/${id}`);
    return res.data;
  },

  inviteMember: async (id, email, role) => {
    const res = await api.post(`/workspaces/${id}/invite`, { email, role });
    return res.data;
  },

  updateMemberRole: async (id, userId, role) => {
    const res = await api.patch(`/workspaces/${id}/members/${userId}/role`, { role });
    return res.data;
  },

  removeMember: async (id, userId) => {
    const res = await api.delete(`/workspaces/${id}/members/${userId}`);
    return res.data;
  },
};
