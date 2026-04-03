import { create } from 'zustand';
import { fileService } from '../services/file.service';

export const useFileStore = create((set, get) => ({
  files: [],
  isLoading: false,
  isUploading: false,
  uploadProgress: 0,

  fetchFiles: async (workspaceId) => {
    set({ isLoading: true });
    try {
      const files = await fileService.getFiles(workspaceId);
      set({ files, isLoading: false });
    } catch (e) {
      set({ isLoading: false });
    }
  },

  uploadFile: async (workspaceId, fileObj) => {
    set({ isUploading: true, uploadProgress: 0 });
    try {
      // Note: In a real app we would use Axios onUploadProgress,
      // but for simplicity we simulate it or just wait
      const newFile = await fileService.uploadFile(workspaceId, fileObj);
      set((state) => ({ 
        files: [newFile, ...state.files],
        isUploading: false,
        uploadProgress: 100 
      }));
      return newFile;
    } catch (e) {
      set({ isUploading: false });
      throw e;
    }
  },

  deleteFile: async (fileId) => {
    await fileService.deleteFile(fileId);
    set((state) => ({ files: state.files.filter(f => f._id !== fileId) }));
  },
}));
