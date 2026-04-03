const express = require('express');
const router = express.Router();
const ActivityLog = require('../models/ActivityLog');
const WorkspaceMember = require('../models/WorkspaceMember');
const authMiddleware = require('../middleware/auth.middleware');

// GET /api/activity/:workspaceId – Get activity log
router.get('/:workspaceId', authMiddleware, async (req, res) => {
  try {
    const member = await WorkspaceMember.findOne({ workspace: req.params.workspaceId, user: req.user._id });
    if (!member) return res.status(403).json({ message: 'Access denied' });
    const logs = await ActivityLog.find({ workspace: req.params.workspaceId })
      .populate('user', 'name avatar')
      .sort({ createdAt: -1 })
      .limit(100);
    res.json({ logs });
  } catch (err) {
    res.status(500).json({ message: 'Failed to get activity log' });
  }
});

module.exports = router;
