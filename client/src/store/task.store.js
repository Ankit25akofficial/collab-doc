import { create } from 'zustand';
import { taskService } from '../services/task.service';

export const useTaskStore = create((set, get) => ({
  tasks: [],
  isLoading: false,

  fetchTasks: async (workspaceId) => {
    set({ isLoading: true });
    try {
      const tasks = await taskService.getTasks(workspaceId);
      set({ tasks, isLoading: false });
    } catch (e) {
      set({ isLoading: false });
    }
  },

  createTask: async (data) => {
    const task = await taskService.createTask(data);
    set((state) => ({ tasks: [...state.tasks, task] }));
    return task;
  },

  updateTaskStatus: async (taskId, status) => {
    // Optimistic update
    const previousTasks = get().tasks;
    set((state) => ({
      tasks: state.tasks.map(t => t._id === taskId ? { ...t, status } : t)
    }));
    
    try {
      const updated = await taskService.updateTask(taskId, { status });
      set((state) => ({
        tasks: state.tasks.map(t => t._id === taskId ? updated : t)
      }));
    } catch (e) {
      // Revert
      set({ tasks: previousTasks });
    }
  },

  updateTaskDetails: async (taskId, data) => {
    const updated = await taskService.updateTask(taskId, data);
    set((state) => ({
      tasks: state.tasks.map(t => t._id === taskId ? updated : t)
    }));
  },

  deleteTask: async (taskId) => {
    await taskService.deleteTask(taskId);
    set((state) => ({ tasks: state.tasks.filter(t => t._id !== taskId) }));
  },
}));
