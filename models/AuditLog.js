const { Schema, model, models } = require('mongoose');

// Append-only record of who did what, when and from where.
const AuditLogSchema = new Schema({
  actor: { type: Schema.Types.ObjectId, ref: 'User', index: true },
  actorName: String,
  action: { type: String, required: true, index: true },
  target: String,
  ip: String,
  meta: Schema.Types.Mixed,
}, { timestamps: { createdAt: true, updatedAt: false } });

AuditLogSchema.index({ createdAt: -1 });

module.exports = models.AuditLog || model('AuditLog', AuditLogSchema);
