const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema({
  workspace: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  action: { type: String, required: true },
  entity: { type: String, enum: ['document', 'task', 'file', 'message', 'workspace', 'member'], required: true },
  entityId: { type: mongoose.Schema.Types.ObjectId, default: null },
  entityTitle: { type: String, default: '' },
}, { timestamps: true });

module.exports = mongoose.model('ActivityLog', activityLogSchema);
