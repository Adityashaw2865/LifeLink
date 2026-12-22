const { Schema, model, models } = require('mongoose');
const { BLOOD_GROUPS, ORGANS, RECIPIENT_STATUS } = require('../lib/constants');

const RecipientProfileSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  recipientId: { type: String, unique: true, index: true }, // e.g. LL-RC-2026-01234
  dob: { type: Date, required: true },
  weightKg: Number,
  bloodGroup: { type: String, enum: BLOOD_GROUPS, required: true, index: true },
  organNeeded: { type: String, enum: ORGANS, required: true, index: true },
  urgency: { type: Number, min: 1, max: 5, default: 3 }, // 1 low … 5 critical
  diagnosis: { type: String, required: true, trim: true },
  hla: [String],
  hospital: { type: Schema.Types.ObjectId, ref: 'Hospital', index: true },
  location: { city: String, lat: Number, lng: Number },
  status: { type: String, enum: RECIPIENT_STATUS, default: 'registered', index: true },
  registeredAt: { type: Date, default: Date.now }, // waiting time is measured from here
}, { timestamps: true });

RecipientProfileSchema.virtual('age').get(function () {
  return this.dob ? Math.floor((Date.now() - this.dob) / 31557600000) : null;
});
RecipientProfileSchema.virtual('waitingDays').get(function () {
  return Math.floor((Date.now() - this.registeredAt) / 864e5);
});
RecipientProfileSchema.set('toJSON', { virtuals: true });

module.exports = models.RecipientProfile || model('RecipientProfile', RecipientProfileSchema);
