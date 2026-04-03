import { create } from 'zustand';
import { documentService } from '../services/document.service';

export const useDocumentStore = create((set, get) => ({
  documents: [],
  activeDocument: null,
  versions: [],
  isLoading: false,

  fetchDocuments: async (workspaceId) => {
    set({ isLoading: true });
    try {
      const docs = await documentService.getDocuments(workspaceId);
      set({ documents: docs, isLoading: false });
    } catch (e) {
      set({ isLoading: false });
    }
  },

  fetchDocument: async (id) => {
    set({ isLoading: true });
    try {
      const doc = await documentService.getDocument(id);
      set({ activeDocument: doc, isLoading: false });
    } catch (e) {
      set({ isLoading: false });
    }
  },

  createDocument: async (workspaceId, title, emoji) => {
    const doc = await documentService.createDocument(workspaceId, title, emoji);
    set(state => ({ documents: [doc, ...state.documents] }));
    return doc;
  },

  updateDocumentMeta: async (id, data) => {
    const updated = await documentService.updateDocument(id, data);
    set(state => ({
      documents: state.documents.map(d => d._id === id ? updated : d),
      activeDocument: state.activeDocument?._id === id ? updated : state.activeDocument
    }));
  },

  deleteDocument: async (id) => {
    await documentService.deleteDocument(id);
    set(state => ({ documents: state.documents.filter(d => d._id !== id) }));
  },

  fetchVersions: async (id) => {
    const versions = await documentService.getVersions(id);
    set({ versions });
  }
}));
