const { Schema, model, models } = require('mongoose');

// Proof that a user accepted a specific statement at a specific time.
const ConsentSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, enum: ['donation_pledge', 'data_sharing', 'family_informed', 'recipient_listing'], required: true },
  text: { type: String, required: true },
  accepted: { type: Boolean, default: true },
  signature: String,
  ip: String,
}, { timestamps: { createdAt: 'acceptedAt', updatedAt: false } });

module.exports = models.Consent || model('Consent', ConsentSchema);
