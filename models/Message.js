const { Schema, model, models } = require('mongoose');

const MessageSchema = new Schema({
  thread: { type: String, required: true, index: true }, // sorted "userA:userB" key
  from: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  to: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  body: { type: String, required: true, maxlength: 2000 },
  readAt: Date,
}, { timestamps: true });

MessageSchema.statics.threadKey = (a, b) => [String(a), String(b)].sort().join(':');

module.exports = models.Message || model('Message', MessageSchema);
