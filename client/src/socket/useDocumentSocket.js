import { useEffect, useRef, useState } from 'react';
import { socketService } from './socket';

export const useDocumentSocket = (documentId, onContentChange, onLoad, onCursorUpdate, onUserTyping, currentUser) => {
  const socket = socketService.getSocket();
  const [collaborators, setCollaborators] = useState([]);
  
  useEffect(() => {
    if (!socket || !documentId) return;

    const token = localStorage.getItem('accessToken');
    socket.emit('join-document', {
      documentId,
      token,
      name: currentUser?.name || '',
      avatar: currentUser?.avatar || '',
    });

    socket.on('load-document', (data) => {
      onLoad(data.content, data.version);
    });

    socket.on('receive-changes', ({ delta, senderId }) => {
      onContentChange(delta, senderId);
    });

    socket.on('collaborators-updated', (users) => {
      setCollaborators(users);
    });

    socket.on('user-joined-doc', (user) => {
      // handled via collaborators-updated
    });

    socket.on('user-left-doc', ({ socketId }) => {
      // handled via collaborators-updated
      if (onUserTyping) onUserTyping({ socketId, isTyping: false }); // clear typing badge on disconnect
    });

    socket.on('cursor-update', (data) => {
      if (onCursorUpdate) onCursorUpdate(data);
    });

    socket.on('user-typing', (data) => {
      if (onUserTyping) onUserTyping(data);
    });

    return () => {
      socket.off('load-document');
      socket.off('receive-changes');
      socket.off('collaborators-updated');
      socket.off('user-joined-doc');
      socket.off('user-left-doc');
      socket.off('cursor-update');
      socket.off('user-typing');
    };
  }, [socket, documentId]);

  const sendChanges = (delta, content) => {
    if (!socket) return;
    socket.emit('document-change', { documentId, delta, content });
  };

  const sendCursor = (range, user) => {
    if (!socket) return;
    socket.emit('cursor-move', { 
      documentId, 
      range, 
      userId: user._id, 
      name: user.name, 
      color: '#6366f1' // We can improve this with the assigned color from socket
    });
  };

  const sendTyping = (isTyping, userName) => {
    if (!socket) return;
    socket.emit('typing-indicator', { documentId, isTyping, name: userName });
  };

  const saveVersion = (content, userId, version) => {
    if (!socket) return;
    socket.emit('save-version', { documentId, content, savedBy: userId, version });
  };

  return { collaborators, sendChanges, sendCursor, sendTyping, saveVersion };
};
