const express = require('express');
const router = express.Router();
const Task = require('../models/Task');
const WorkspaceMember = require('../models/WorkspaceMember');
const ActivityLog = require('../models/ActivityLog');
const authMiddleware = require('../middleware/auth.middleware');

// GET /api/tasks/:workspaceId – Get all tasks
router.get('/:workspaceId', authMiddleware, async (req, res) => {
  try {
    const member = await WorkspaceMember.findOne({ workspace: req.params.workspaceId, user: req.user._id });
    if (!member) return res.status(403).json({ message: 'Access denied' });
    const tasks = await Task.find({ workspace: req.params.workspaceId })
      .populate('assignee', 'name avatar')
      .populate('createdBy', 'name avatar')
      .sort({ position: 1, createdAt: -1 });
    res.json({ tasks });
  } catch (err) {
    res.status(500).json({ message: 'Failed to get tasks' });
  }
});

// POST /api/tasks – Create task
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { title, description, workspaceId, assignee, dueDate, priority, status } = req.body;
    const member = await WorkspaceMember.findOne({ workspace: workspaceId, user: req.user._id });
    if (!member || member.role === 'viewer') return res.status(403).json({ message: 'No permission' });
    const task = new Task({ title, description, workspace: workspaceId, assignee, dueDate, priority, status, createdBy: req.user._id });
    await task.save();
    await task.populate(['assignee', 'createdBy']);
    await ActivityLog.create({ workspace: workspaceId, user: req.user._id, action: 'created task', entity: 'task', entityId: task._id, entityTitle: title });
    res.status(201).json({ task });
  } catch (err) {
    res.status(500).json({ message: 'Failed to create task', error: err.message });
  }
});

// PATCH /api/tasks/:id – Update task (status, assignee, etc.)
router.patch('/:id', authMiddleware, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });
    const member = await WorkspaceMember.findOne({ workspace: task.workspace, user: req.user._id });
    if (!member || member.role === 'viewer') return res.status(403).json({ message: 'No permission' });
    const updated = await Task.findByIdAndUpdate(req.params.id, req.body, { new: true })
      .populate('assignee', 'name avatar').populate('createdBy', 'name avatar');
    res.json({ task: updated });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update task' });
  }
});

// DELETE /api/tasks/:id
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Not found' });
    const member = await WorkspaceMember.findOne({ workspace: task.workspace, user: req.user._id });
    if (!member || member.role === 'viewer') return res.status(403).json({ message: 'No permission' });
    await Task.findByIdAndDelete(req.params.id);
    res.json({ message: 'Task deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete task' });
  }
});

// POST /api/tasks/:id/comments – Add comment
router.post('/:id/comments', authMiddleware, async (req, res) => {
  try {
    const { content } = req.body;
    const task = await Task.findByIdAndUpdate(
      req.params.id,
      { $push: { comments: { author: req.user._id, content } } },
      { new: true }
    ).populate('comments.author', 'name avatar');
    res.json({ task });
  } catch (err) {
    res.status(500).json({ message: 'Failed to add comment' });
  }
});

module.exports = router;
