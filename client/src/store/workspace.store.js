import { create } from 'zustand';
import { workspaceService } from '../services/workspace.service';

export const useWorkspaceStore = create((set, get) => ({
  workspaces: [],
  currentWorkspace: null,
  currentRole: null,
  members: [],
  isLoading: false,       // for workspace list (Dashboard)
  isDetailLoading: false, // for workspace details (WorkspaceLayout)
  error: null,

  fetchWorkspaces: async () => {
    set({ isLoading: true });
    try {
      const workspaces = await workspaceService.getWorkspaces();
      set({ workspaces, isLoading: false, error: null });
    } catch (error) {
      set({ error: error.message, isLoading: false });
    }
  },

  fetchWorkspaceDetails: async (id) => {
    set({ isDetailLoading: true });
    try {
      const data = await workspaceService.getWorkspace(id);
      set({
        currentWorkspace: data.workspace,
        members: data.members,
        currentRole: data.role,
        isDetailLoading: false,
        error: null,
      });
    } catch (error) {
      set({ error: error.message, isDetailLoading: false });
    }
  },

  createWorkspace: async (data) => {
    const workspace = await workspaceService.createWorkspace(data);
    set((state) => ({
      workspaces: [...state.workspaces, { ...workspace, role: 'owner' }],
    }));
    return workspace;
  },
}));
