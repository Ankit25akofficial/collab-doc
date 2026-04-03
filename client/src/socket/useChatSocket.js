import { useEffect } from 'react';
import { socketService } from './socket';

export const useChatSocket = (workspaceId, user, onNewMessage, onOnlineUsers, onTypingStart, onTypingStop) => {
  const socket = socketService.getSocket();

  useEffect(() => {
    if (!socket || !workspaceId || !user) return;

    const token = localStorage.getItem('accessToken');
    socket.emit('user-online', { token });
    socket.emit('join-workspace', { workspaceId });

    socket.on('online-users', (users) => {
      if (onOnlineUsers) onOnlineUsers(users);
    });

    socket.on('new-message', (message) => {
      if (onNewMessage) onNewMessage(message);
    });

    socket.on('user-typing', ({ userId, name }) => {
      if (onTypingStart) onTypingStart({ userId, name });
    });

    socket.on('user-stopped-typing', ({ userId }) => {
      if (onTypingStop) onTypingStop(userId);
    });

    return () => {
      socket.off('online-users');
      socket.off('new-message');
      socket.off('user-typing');
      socket.off('user-stopped-typing');
    };
  }, [socket, workspaceId, user]);

  const sendMessage = (content, type = 'text', fileUrl = null, fileName = null) => {
    if (!socket) return;
    socket.emit('send-message', {
      workspaceId,
      content,
      type,
      fileUrl,
      fileName,
      senderId: user._id,
    });
  };

  const notifyTyping = (isTyping) => {
    if (!socket) return;
    if (isTyping) {
      socket.emit('typing-start', { workspaceId, userId: user._id, name: user.name });
    } else {
      socket.emit('typing-stop', { workspaceId, userId: user._id });
    }
  };

  return { sendMessage, notifyTyping };
};
