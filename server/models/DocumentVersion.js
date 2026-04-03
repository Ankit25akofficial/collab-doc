const mongoose = require('mongoose');

const documentVersionSchema = new mongoose.Schema({
  document: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', required: true },
  content: { type: Object, required: true },
  savedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  version: { type: Number, required: true },
}, { timestamps: true });

module.exports = mongoose.model('DocumentVersion', documentVersionSchema);
