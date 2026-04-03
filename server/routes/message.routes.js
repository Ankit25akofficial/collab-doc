const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const WorkspaceMember = require('../models/WorkspaceMember');
const authMiddleware = require('../middleware/auth.middleware');

// GET /api/messages/:workspaceId – Get group messages
router.get('/:workspaceId', authMiddleware, async (req, res) => {
  try {
    const member = await WorkspaceMember.findOne({ workspace: req.params.workspaceId, user: req.user._id });
    if (!member) return res.status(403).json({ message: 'Access denied' });
    const page = parseInt(req.query.page) || 1;
    const limit = 50;
    const messages = await Message.find({ workspace: req.params.workspaceId, isPrivate: false })
      .populate('sender', 'name avatar status')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);
    res.json({ messages: messages.reverse() });
  } catch (err) {
    res.status(500).json({ message: 'Failed to get messages' });
  }
});

// GET /api/messages/:workspaceId/dm/:userId – Get private messages
router.get('/:workspaceId/dm/:userId', authMiddleware, async (req, res) => {
  try {
    const messages = await Message.find({
      workspace: req.params.workspaceId,
      isPrivate: true,
      $or: [
        { sender: req.user._id, recipientId: req.params.userId },
        { sender: req.params.userId, recipientId: req.user._id },
      ],
    }).populate('sender', 'name avatar').sort({ createdAt: 1 }).limit(100);
    res.json({ messages });
  } catch (err) {
    res.status(500).json({ message: 'Failed to get DMs' });
  }
});

// PATCH /api/messages/:id/read – Mark message as read
router.patch('/:id/read', authMiddleware, async (req, res) => {
  try {
    await Message.findByIdAndUpdate(req.params.id, { $addToSet: { readBy: req.user._id } });
    res.json({ message: 'Marked as read' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to mark read' });
  }
});

module.exports = router;
