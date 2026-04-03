import api from './api';

export const fileService = {
  getFiles: async (workspaceId) => {
    const res = await api.get(`/files/${workspaceId}`);
    return res.data.files;
  },

  uploadFile: async (workspaceId, file) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('workspaceId', workspaceId);

    const res = await api.post('/files/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data.file;
  },

  deleteFile: async (fileId) => {
    const res = await api.delete(`/files/${fileId}`);
    return res.data;
  },
};
