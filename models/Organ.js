const { Schema, model, models } = require('mongoose');
const { ORGANS } = require('../lib/constants');

// One row in a hospital's organ availability log.
const OrganSchema = new Schema({
  type: { type: String, enum: ORGANS, required: true, index: true },
  donor: { type: Schema.Types.ObjectId, ref: 'DonorProfile', required: true },
  hospital: { type: Schema.Types.ObjectId, ref: 'Hospital', required: true, index: true },
  viabilityHours: { type: Number, required: true, min: 1 },
  expiresAt: { type: Date, required: true, index: true },
  status: { type: String, enum: ['available', 'allocated', 'expired', 'discarded'], default: 'available', index: true },
}, { timestamps: true });

OrganSchema.virtual('hoursLeft').get(function () {
  return Math.max(0, Math.round((this.expiresAt - Date.now()) / 36e5));
});
OrganSchema.set('toJSON', { virtuals: true });

module.exports = models.Organ || model('Organ', OrganSchema);
