const Message = require('../models/Message');
const User = require('../models/User');
const Notification = require('../models/Notification');
const jwt = require('jsonwebtoken');

// Track online users: userId → socketId
const onlineUsers = new Map();

const setupChatSocket = (io) => {
  io.on('connection', async (socket) => {
    // Authenticate user
    socket.on('user-online', async ({ token }) => {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        socket.userId = decoded.userId;
        onlineUsers.set(decoded.userId, socket.id);
        await User.findByIdAndUpdate(decoded.userId, { status: 'online' });
        io.emit('online-users', Array.from(onlineUsers.keys()));
      } catch (err) {}
    });

    // Join workspace chat room
    socket.on('join-workspace', ({ workspaceId }) => {
      socket.join(`workspace:${workspaceId}`);
    });

    // Send group message
    socket.on('send-message', async ({ workspaceId, content, type, fileUrl, fileName, senderId }) => {
      try {
        const message = new Message({
          workspace: workspaceId,
          sender: senderId,
          content,
          type: type || 'text',
          fileUrl,
          fileName,
          isPrivate: false,
        });
        await message.save();
        await message.populate('sender', 'name avatar status');
        io.to(`workspace:${workspaceId}`).emit('new-message', message);
      } catch (err) {
        socket.emit('message-error', 'Failed to send message');
      }
    });

    // Send private DM
    socket.on('send-dm', async ({ workspaceId, content, senderId, recipientId }) => {
      try {
        const message = new Message({
          workspace: workspaceId,
          sender: senderId,
          content,
          isPrivate: true,
          recipientId,
        });
        await message.save();
        await message.populate('sender', 'name avatar status');

        // Emit to both sender and recipient
        socket.emit('new-dm', message);
        const recipientSocketId = onlineUsers.get(recipientId);
        if (recipientSocketId) {
          io.to(recipientSocketId).emit('new-dm', message);
          // Notification
          const notif = await Notification.create({
            recipient: recipientId,
            sender: senderId,
            type: 'message',
            message: `New message from ${message.sender.name}`,
            workspace: workspaceId,
          });
          io.to(recipientSocketId).emit('new-notification', notif);
        }
      } catch (err) {
        socket.emit('message-error', 'Failed to send DM');
      }
    });

    // Typing indicator
    socket.on('typing-start', ({ workspaceId, userId, name }) => {
      socket.to(`workspace:${workspaceId}`).emit('user-typing', { userId, name });
    });

    socket.on('typing-stop', ({ workspaceId, userId }) => {
      socket.to(`workspace:${workspaceId}`).emit('user-stopped-typing', { userId });
    });

    // Message read
    socket.on('message-read', async ({ messageId, userId }) => {
      await Message.findByIdAndUpdate(messageId, { $addToSet: { readBy: userId } });
      socket.broadcast.emit('message-read-update', { messageId, userId });
    });

    // Disconnect
    socket.on('disconnect', async () => {
      if (socket.userId) {
        onlineUsers.delete(socket.userId);
        await User.findByIdAndUpdate(socket.userId, { status: 'offline' });
        io.emit('online-users', Array.from(onlineUsers.keys()));
      }
    });
  });
};

module.exports = setupChatSocket;
