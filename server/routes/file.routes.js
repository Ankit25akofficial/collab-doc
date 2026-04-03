const express = require('express');
const router = express.Router();
const File = require('../models/File');
const WorkspaceMember = require('../models/WorkspaceMember');
const ActivityLog = require('../models/ActivityLog');
const authMiddleware = require('../middleware/auth.middleware');
const upload = require('../middleware/upload.middleware');
const path = require('path');

// GET /api/files/:workspaceId – Get files in workspace
router.get('/:workspaceId', authMiddleware, async (req, res) => {
  try {
    const member = await WorkspaceMember.findOne({ workspace: req.params.workspaceId, user: req.user._id });
    if (!member) return res.status(403).json({ message: 'Access denied' });
    const files = await File.find({ workspace: req.params.workspaceId })
      .populate('uploadedBy', 'name avatar')
      .sort({ createdAt: -1 });
    res.json({ files });
  } catch (err) {
    res.status(500).json({ message: 'Failed to get files' });
  }
});

// POST /api/files/upload/:workspaceId – Upload file
router.post('/upload/:workspaceId', authMiddleware, upload.single('file'), async (req, res) => {
  try {
    const member = await WorkspaceMember.findOne({ workspace: req.params.workspaceId, user: req.user._id });
    if (!member || member.role === 'viewer') return res.status(403).json({ message: 'No permission' });
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
    const fileRecord = new File({
      name: req.file.filename,
      originalName: req.file.originalname,
      url: `/uploads/${req.file.filename}`,
      mimetype: req.file.mimetype,
      size: req.file.size,
      workspace: req.params.workspaceId,
      uploadedBy: req.user._id,
    });
    await fileRecord.save();
    await fileRecord.populate('uploadedBy', 'name avatar');
    await ActivityLog.create({ workspace: req.params.workspaceId, user: req.user._id, action: 'uploaded file', entity: 'file', entityId: fileRecord._id, entityTitle: req.file.originalname });
    res.status(201).json({ file: fileRecord });
  } catch (err) {
    res.status(500).json({ message: 'Upload failed', error: err.message });
  }
});

// DELETE /api/files/:id
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const file = await File.findById(req.params.id);
    if (!file) return res.status(404).json({ message: 'Not found' });
    const member = await WorkspaceMember.findOne({ workspace: file.workspace, user: req.user._id });
    if (!member || member.role === 'viewer') return res.status(403).json({ message: 'No permission' });
    await File.findByIdAndDelete(req.params.id);
    res.json({ message: 'File deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Delete failed' });
  }
});

module.exports = router;
