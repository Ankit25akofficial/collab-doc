const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  type: {
    type: String,
    enum: ['document_edit', 'task_assign', 'mention', 'file_upload', 'workspace_invite', 'message', 'task_comment'],
    required: true,
  },
  message: { type: String, required: true },
  link: { type: String, default: '' },
  isRead: { type: Boolean, default: false },
  workspace: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', default: null },
}, { timestamps: true });

module.exports = mongoose.model('Notification', notificationSchema);
