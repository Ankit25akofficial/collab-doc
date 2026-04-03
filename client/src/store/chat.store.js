import { create } from 'zustand';
import { messageService } from '../services/message.service';

export const useChatStore = create((set, get) => ({
  messages: [],
  onlineUsers: [],
  typingUsers: [],
  isLoading: false,

  fetchMessages: async (workspaceId) => {
    set({ isLoading: true });
    try {
      const data = await messageService.getMessages(workspaceId);
      set({ messages: data.messages, isLoading: false });
    } catch (e) {
      set({ isLoading: false });
    }
  },

  addMessage: (message) => {
    set((state) => ({ messages: [...state.messages, message] }));
  },

  setOnlineUsers: (users) => set({ onlineUsers: users }),
  
  addTypingUser: (user) => set((state) => ({ 
    typingUsers: [...state.typingUsers.filter(u => u.userId !== user.userId), user] 
  })),
  
  removeTypingUser: (userId) => set((state) => ({ 
    typingUsers: state.typingUsers.filter(u => u.userId !== userId) 
  })),
}));
