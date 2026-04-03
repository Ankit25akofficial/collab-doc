const Document = require('../models/Document');
const DocumentVersion = require('../models/DocumentVersion');
const WorkspaceMember = require('../models/WorkspaceMember');
const jwt = require('jsonwebtoken');

// Map: documentId → Set of connected users { socketId, userId, name, avatar, color }
const documentRooms = new Map();

const CURSOR_COLORS = ['#6366f1', '#ec4899', '#10b981', '#f59e0b', '#3b82f6', '#8b5cf6'];

const setupDocumentSocket = (io) => {
  io.on('connection', async (socket) => {
    // Join document room
    socket.on('join-document', async ({ documentId, token, name, avatar }) => {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const doc = await Document.findById(documentId).populate('createdBy', 'name avatar');
        if (!doc) return socket.emit('error', 'Document not found');

        const member = await WorkspaceMember.findOne({ workspace: doc.workspace, user: decoded.userId });
        if (!member) return socket.emit('error', 'Access denied');

        socket.join(`doc:${documentId}`);
        socket.userId = decoded.userId;
        socket.documentId = documentId;
        socket.userName = name || 'Someone';

        if (!documentRooms.has(documentId)) documentRooms.set(documentId, new Map());
        const roomUsers = documentRooms.get(documentId);
        const colorIdx = roomUsers.size % CURSOR_COLORS.length;
        const userEntry = {
          socketId: socket.id,
          userId: decoded.userId,
          name: name || 'Someone',
          avatar: avatar || '',
          color: CURSOR_COLORS[colorIdx],
        };
        roomUsers.set(socket.id, userEntry);

        // Send current document content to the joining user
        socket.emit('load-document', { content: doc.content, version: doc.version });

        // Send current collaborators list to everyone in the room
        const collaborators = Array.from(roomUsers.values());
        io.to(`doc:${documentId}`).emit('collaborators-updated', collaborators);

      } catch (err) {
        socket.emit('error', 'Failed to join document');
      }
    });

    // Receive document changes and broadcast to others in the room
    socket.on('document-change', async ({ documentId, delta, content }) => {
      socket.to(`doc:${documentId}`).emit('receive-changes', { delta, senderId: socket.id });

      // Auto-save to database (debounced on client, saved here)
      try {
        await Document.findByIdAndUpdate(documentId, { content, $inc: { version: 1 } });
      } catch (err) {
        console.error('Auto-save error:', err);
      }
    });

    // Save a named version
    socket.on('save-version', async ({ documentId, content, savedBy, version }) => {
      try {
        await DocumentVersion.create({ document: documentId, content, savedBy, version });
        io.to(`doc:${documentId}`).emit('version-saved', { version });
      } catch (err) {
        console.error('Version save error:', err);
      }
    });

    // Cursor movement
    socket.on('cursor-move', ({ documentId, range, userId, name, color }) => {
      socket.to(`doc:${documentId}`).emit('cursor-update', { range, userId, name, color, socketId: socket.id });
    });

    // Typing indicator
    socket.on('typing-indicator', ({ documentId, isTyping, name }) => {
      const roomUsers = documentRooms.get(documentId);
      const userInfo = roomUsers ? roomUsers.get(socket.id) : null;
      const color = userInfo ? userInfo.color : '#6366f1';
      socket.to(`doc:${documentId}`).emit('user-typing', {
        socketId: socket.id,
        userId: socket.userId,
        name: name || 'Someone',
        color,
        isTyping,
      });
    });

    // Handle disconnect
    socket.on('disconnect', () => {
      if (socket.documentId) {
        const roomUsers = documentRooms.get(socket.documentId);
        if (roomUsers) {
          roomUsers.delete(socket.id);
          if (roomUsers.size === 0) documentRooms.delete(socket.documentId);
          else io.to(`doc:${socket.documentId}`).emit('collaborators-updated', Array.from(roomUsers.values()));
        }
        io.to(`doc:${socket.documentId}`).emit('user-left-doc', { socketId: socket.id });
      }
    });
  });
};

module.exports = setupDocumentSocket;
