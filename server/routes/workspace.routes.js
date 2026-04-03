const express = require('express');
const router = express.Router();
const Workspace = require('../models/Workspace');
const WorkspaceMember = require('../models/WorkspaceMember');
const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');
const authMiddleware = require('../middleware/auth.middleware');

// POST /api/workspaces – Create workspace
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { name, description, icon, color } = req.body;
    const workspace = new Workspace({ name, description, icon, color, owner: req.user._id });
    await workspace.save();
    // Add owner as member
    await WorkspaceMember.create({ workspace: workspace._id, user: req.user._id, role: 'owner' });
    await ActivityLog.create({ workspace: workspace._id, user: req.user._id, action: 'created workspace', entity: 'workspace', entityId: workspace._id, entityTitle: name });
    res.status(201).json({ workspace });
  } catch (err) {
    res.status(500).json({ message: 'Failed to create workspace', error: err.message });
  }
});

// GET /api/workspaces – Get all workspaces for user
router.get('/', authMiddleware, async (req, res) => {
  try {
    const memberships = await WorkspaceMember.find({ user: req.user._id }).populate('workspace');
    const workspaces = memberships.map(m => ({ ...m.workspace.toObject(), role: m.role }));
    res.json({ workspaces });
  } catch (err) {
    res.status(500).json({ message: 'Failed to get workspaces' });
  }
});

// GET /api/workspaces/:id – Get single workspace
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const workspace = await Workspace.findById(req.params.id).populate('owner', 'name email avatar');
    if (!workspace) return res.status(404).json({ message: 'Workspace not found' });
    const member = await WorkspaceMember.findOne({ workspace: req.params.id, user: req.user._id });
    if (!member) return res.status(403).json({ message: 'Access denied' });
    const members = await WorkspaceMember.find({ workspace: req.params.id }).populate('user', 'name email avatar status');
    res.json({ workspace, members, role: member.role });
  } catch (err) {
    res.status(500).json({ message: 'Failed to get workspace' });
  }
});

// PATCH /api/workspaces/:id – Update workspace
router.patch('/:id', authMiddleware, async (req, res) => {
  try {
    const member = await WorkspaceMember.findOne({ workspace: req.params.id, user: req.user._id });
    if (!member || !['owner', 'admin'].includes(member.role)) return res.status(403).json({ message: 'Access denied' });
    const workspace = await Workspace.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ workspace });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update workspace' });
  }
});

// DELETE /api/workspaces/:id – Delete workspace (owner only)
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const workspace = await Workspace.findById(req.params.id);
    if (!workspace) return res.status(404).json({ message: 'Not found' });
    if (workspace.owner.toString() !== req.user._id.toString()) return res.status(403).json({ message: 'Only owner can delete' });
    await Workspace.findByIdAndDelete(req.params.id);
    await WorkspaceMember.deleteMany({ workspace: req.params.id });
    res.json({ message: 'Workspace deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete workspace' });
  }
});

// POST /api/workspaces/:id/invite – Invite user by email
router.post('/:id/invite', authMiddleware, async (req, res) => {
  try {
    const { email, role } = req.body;
    const member = await WorkspaceMember.findOne({ workspace: req.params.id, user: req.user._id });
    if (!member || !['owner', 'admin'].includes(member.role)) return res.status(403).json({ message: 'Access denied' });
    const invitee = await User.findOne({ email });
    if (!invitee) return res.status(404).json({ message: 'User not found with that email' });
    const existing = await WorkspaceMember.findOne({ workspace: req.params.id, user: invitee._id });
    if (existing) return res.status(409).json({ message: 'User already a member' });
    await WorkspaceMember.create({ workspace: req.params.id, user: invitee._id, role: role || 'editor' });
    await ActivityLog.create({ workspace: req.params.id, user: req.user._id, action: `invited ${invitee.name}`, entity: 'member', entityId: invitee._id, entityTitle: invitee.name });
    res.json({ message: 'User invited successfully', invitee });
  } catch (err) {
    res.status(500).json({ message: 'Invite failed', error: err.message });
  }
});

// PATCH /api/workspaces/:id/members/:userId/role – Change member role
router.patch('/:id/members/:userId/role', authMiddleware, async (req, res) => {
  try {
    const owner = await WorkspaceMember.findOne({ workspace: req.params.id, user: req.user._id, role: 'owner' });
    if (!owner) return res.status(403).json({ message: 'Only owner can change roles' });
    await WorkspaceMember.findOneAndUpdate({ workspace: req.params.id, user: req.params.userId }, { role: req.body.role });
    res.json({ message: 'Role updated' });
  } catch (err) {
    res.status(500).json({ message: 'Role update failed' });
  }
});

// DELETE /api/workspaces/:id/members/:userId – Remove member
router.delete('/:id/members/:userId', authMiddleware, async (req, res) => {
  try {
    const member = await WorkspaceMember.findOne({ workspace: req.params.id, user: req.user._id });
    if (!member || !['owner', 'admin'].includes(member.role)) return res.status(403).json({ message: 'Access denied' });
    await WorkspaceMember.findOneAndDelete({ workspace: req.params.id, user: req.params.userId });
    res.json({ message: 'Member removed' });
  } catch (err) {
    res.status(500).json({ message: 'Remove member failed' });
  }
});

module.exports = router;
