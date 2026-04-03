const mongoose = require('mongoose');
const crypto = require('crypto');

const documentSchema = new mongoose.Schema({
  title: { type: String, default: 'Untitled Document', trim: true },
  content: { type: Object, default: { ops: [] } },
  workspace: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  version: { type: Number, default: 1 },
  emoji: { type: String, default: '📄' },

  // Public link sharing
  isPublic: { type: Boolean, default: false },
  publicLinkToken: { type: String, default: null, index: true },
  publicRole: { type: String, enum: ['viewer', 'editor'], default: 'viewer' },

  // Per-user document access (users outside the workspace)
  sharedWith: [{
    user:  { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    role:  { type: String, enum: ['editor', 'viewer'], default: 'viewer' },
    addedAt: { type: Date, default: Date.now },
  }],

  collaborators: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
}, { timestamps: true });

// Generate a random public link token
documentSchema.methods.generatePublicToken = function () {
  this.publicLinkToken = crypto.randomBytes(20).toString('hex');
};

module.exports = mongoose.model('Document', documentSchema);
