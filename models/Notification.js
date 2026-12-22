const { Schema, model, models } = require('mongoose');

const NotificationSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true },
  body: String,
  type: { type: String, enum: ['info', 'match', 'approval', 'message', 'alert'], default: 'info' },
  link: String,
  read: { type: Boolean, default: false, index: true },
}, { timestamps: true });

NotificationSchema.index({ user: 1, createdAt: -1 });

module.exports = models.Notification || model('Notification', NotificationSchema);
