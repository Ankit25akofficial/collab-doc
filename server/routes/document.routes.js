const express = require('express');
const router = express.Router();
const Document = require('../models/Document');
const DocumentVersion = require('../models/DocumentVersion');
const WorkspaceMember = require('../models/WorkspaceMember');
const ActivityLog = require('../models/ActivityLog');
const User = require('../models/User');
const authMiddleware = require('../middleware/auth.middleware');

// Helper: check workspace membership
const checkMember = async (workspaceId, userId) => {
  return WorkspaceMember.findOne({ workspace: workspaceId, user: userId });
};

// Helper: check if user can access document (workspace member OR sharedWith)
const canAccess = async (doc, userId) => {
  const member = await checkMember(doc.workspace, userId);
  if (member) return { role: member.role, source: 'workspace' };
  const shared = doc.sharedWith.find(s => s.user.toString() === userId.toString());
  if (shared) return { role: shared.role, source: 'share' };
  return null;
};

// ─── CRUD ─────────────────────────────────────────────────────────────────────

// POST /api/documents – Create document
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { title, workspaceId, emoji } = req.body;
    const member = await checkMember(workspaceId, req.user._id);
    if (!member || member.role === 'viewer') return res.status(403).json({ message: 'No permission' });
    const doc = new Document({ title, workspace: workspaceId, createdBy: req.user._id, emoji });
    await doc.save();
    await ActivityLog.create({ workspace: workspaceId, user: req.user._id, action: 'created document', entity: 'document', entityId: doc._id, entityTitle: title });
    res.status(201).json({ document: doc });
  } catch (err) {
    res.status(500).json({ message: 'Failed to create document', error: err.message });
  }
});

// GET /api/documents/workspace/:workspaceId – Get all docs in workspace
router.get('/workspace/:workspaceId', authMiddleware, async (req, res) => {
  try {
    const member = await checkMember(req.params.workspaceId, req.user._id);
    if (!member) return res.status(403).json({ message: 'Access denied' });
    const documents = await Document.find({ workspace: req.params.workspaceId })
      .populate('createdBy', 'name avatar')
      .sort({ updatedAt: -1 });
    res.json({ documents });
  } catch (err) {
    res.status(500).json({ message: 'Failed to get documents' });
  }
});

// GET /api/documents/public/:token – Open via public link (no auth required)
router.get('/public/:token', async (req, res) => {
  try {
    const doc = await Document.findOne({ publicLinkToken: req.params.token, isPublic: true })
      .populate('createdBy', 'name avatar');
    if (!doc) return res.status(404).json({ message: 'Link not found or expired' });
    res.json({ document: doc, role: doc.publicRole });
  } catch (err) {
    res.status(500).json({ message: 'Failed to open document' });
  }
});

// GET /api/documents/:id – Get single document
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id)
      .populate('createdBy', 'name avatar')
      .populate('sharedWith.user', 'name email avatar');
    if (!doc) return res.status(404).json({ message: 'Document not found' });
    const access = await canAccess(doc, req.user._id);
    if (!access) return res.status(403).json({ message: 'Access denied' });
    res.json({ document: doc, userRole: access.role });
  } catch (err) {
    console.error('GET DOC ERROR:', err);
    res.status(500).json({ message: 'Failed to get document', error: err.message });
  }
});

// PATCH /api/documents/:id – Update document title/emoji
router.patch('/:id', authMiddleware, async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Not found' });
    const access = await canAccess(doc, req.user._id);
    if (!access || access.role === 'viewer') return res.status(403).json({ message: 'No permission' });
    const updated = await Document.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ document: updated });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update document' });
  }
});

// DELETE /api/documents/:id – Delete document
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Not found' });
    const member = await checkMember(doc.workspace, req.user._id);
    if (!member || !['owner', 'admin', 'editor'].includes(member.role)) return res.status(403).json({ message: 'No permission' });
    if (doc.createdBy.toString() !== req.user._id.toString() && !['owner', 'admin'].includes(member.role)) {
      return res.status(403).json({ message: 'Only creator or admin can delete' });
    }
    await Document.findByIdAndDelete(req.params.id);
    await DocumentVersion.deleteMany({ document: req.params.id });
    res.json({ message: 'Document deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete document' });
  }
});

// GET /api/documents/:id/versions – Get version history
router.get('/:id/versions', authMiddleware, async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Not found' });
    const access = await canAccess(doc, req.user._id);
    if (!access) return res.status(403).json({ message: 'Access denied' });
    const versions = await DocumentVersion.find({ document: req.params.id })
      .populate('savedBy', 'name avatar').sort({ createdAt: -1 }).limit(20);
    res.json({ versions });
  } catch (err) {
    res.status(500).json({ message: 'Failed to get versions' });
  }
});

// ─── SHARE APIs ───────────────────────────────────────────────────────────────

// GET /api/documents/:id/share – Get share state
router.get('/:id/share', authMiddleware, async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id)
      .populate('sharedWith.user', 'name email avatar');
    if (!doc) return res.status(404).json({ message: 'Not found' });
    const member = await checkMember(doc.workspace, req.user._id);
    if (!member) return res.status(403).json({ message: 'Access denied' });
    res.json({
      isPublic: doc.isPublic,
      publicLinkToken: doc.publicLinkToken,
      publicRole: doc.publicRole,
      sharedWith: doc.sharedWith,
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to get share info' });
  }
});

// POST /api/documents/:id/share/link – Enable/update public link
router.post('/:id/share/link', authMiddleware, async (req, res) => {
  try {
    const { publicRole = 'viewer' } = req.body;
    const doc = await Document.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Not found' });
    const member = await checkMember(doc.workspace, req.user._id);
    if (!member || !['owner', 'admin', 'editor'].includes(member.role)) return res.status(403).json({ message: 'No permission' });

    if (!doc.publicLinkToken) doc.generatePublicToken();
    doc.isPublic = true;
    doc.publicRole = publicRole;
    await doc.save();

    const link = `${process.env.CLIENT_URL || 'http://localhost:5173'}/shared/${doc.publicLinkToken}`;
    res.json({ link, publicLinkToken: doc.publicLinkToken, publicRole: doc.publicRole });
  } catch (err) {
    res.status(500).json({ message: 'Failed to create link' });
  }
});

// DELETE /api/documents/:id/share/link – Disable public link
router.delete('/:id/share/link', authMiddleware, async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Not found' });
    const member = await checkMember(doc.workspace, req.user._id);
    if (!member || !['owner', 'admin', 'editor'].includes(member.role)) return res.status(403).json({ message: 'No permission' });

    doc.isPublic = false;
    doc.publicLinkToken = null;
    await doc.save();
    res.json({ message: 'Public link disabled' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to disable link' });
  }
});

// POST /api/documents/:id/share/user – Invite a user by email
router.post('/:id/share/user', authMiddleware, async (req, res) => {
  try {
    const { email, role = 'viewer' } = req.body;
    const doc = await Document.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Not found' });
    const member = await checkMember(doc.workspace, req.user._id);
    if (!member || !['owner', 'admin', 'editor'].includes(member.role)) return res.status(403).json({ message: 'No permission' });

    const invitedUser = await User.findOne({ email: email.toLowerCase() });
    if (!invitedUser) return res.status(404).json({ message: 'No user found with that email' });
    if (invitedUser._id.toString() === req.user._id.toString()) return res.status(400).json({ message: "You can't invite yourself" });

    // Update role if already shared
    const existing = doc.sharedWith.find(s => s.user.toString() === invitedUser._id.toString());
    if (existing) {
      existing.role = role;
    } else {
      doc.sharedWith.push({ user: invitedUser._id, role });
    }
    await doc.save();
    await doc.populate('sharedWith.user', 'name email avatar');

    res.json({ sharedWith: doc.sharedWith, message: `Shared with ${invitedUser.name} as ${role}` });
  } catch (err) {
    res.status(500).json({ message: 'Failed to share', error: err.message });
  }
});

// PATCH /api/documents/:id/share/user/:userId – Change role of a shared user
router.patch('/:id/share/user/:userId', authMiddleware, async (req, res) => {
  try {
    const { role } = req.body;
    const doc = await Document.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Not found' });
    const member = await checkMember(doc.workspace, req.user._id);
    if (!member || !['owner', 'admin', 'editor'].includes(member.role)) return res.status(403).json({ message: 'No permission' });

    const entry = doc.sharedWith.find(s => s.user.toString() === req.params.userId);
    if (!entry) return res.status(404).json({ message: 'User not in shared list' });
    entry.role = role;
    await doc.save();
    await doc.populate('sharedWith.user', 'name email avatar');
    res.json({ sharedWith: doc.sharedWith });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update role' });
  }
});

// DELETE /api/documents/:id/share/user/:userId – Remove a shared user
router.delete('/:id/share/user/:userId', authMiddleware, async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Not found' });
    const member = await checkMember(doc.workspace, req.user._id);
    if (!member || !['owner', 'admin', 'editor'].includes(member.role)) return res.status(403).json({ message: 'No permission' });

    doc.sharedWith = doc.sharedWith.filter(s => s.user.toString() !== req.params.userId);
    await doc.save();
    res.json({ message: 'Access removed' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to remove access' });
  }
});

module.exports = router;
