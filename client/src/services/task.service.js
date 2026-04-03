import api from './api';

export const taskService = {
  getTasks: async (workspaceId) => {
    const res = await api.get(`/tasks/${workspaceId}`);
    return res.data.tasks;
  },

  createTask: async (data) => {
    const res = await api.post('/tasks', data);
    return res.data.task;
  },

  updateTask: async (taskId, data) => {
    const res = await api.patch(`/tasks/${taskId}`, data);
    return res.data.task;
  },

  deleteTask: async (taskId) => {
    const res = await api.delete(`/tasks/${taskId}`);
    return res.data;
  },

  addComment: async (taskId, content) => {
    const res = await api.post(`/tasks/${taskId}/comments`, { content });
    return res.data.task;
  },
};
