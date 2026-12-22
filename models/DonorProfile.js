const { Schema, model, models } = require('mongoose');
const { BLOOD_GROUPS, ORGANS } = require('../lib/constants');

const DonorProfileSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  donorId: { type: String, unique: true, index: true }, // e.g. LL-DN-2026-04821
  dob: { type: Date, required: true },
  gender: { type: String, enum: ['male', 'female', 'other'] },
  bloodGroup: { type: String, enum: BLOOD_GROUPS, required: true, index: true },
  weightKg: Number,
  hla: [String],
  conditions: [String],
  organs: [{ type: String, enum: ORGANS }],
  donationType: { type: String, enum: ['deceased', 'living'], default: 'deceased' },
  nextOfKin: { name: String, relation: String, phone: String, email: String },
  location: { city: String, lat: Number, lng: Number },
  status: { type: String, enum: ['pending', 'verified', 'withdrawn'], default: 'pending', index: true },
  idDocument: { type: Schema.Types.ObjectId, ref: 'Document' },
}, { timestamps: true });

DonorProfileSchema.virtual('age').get(function () {
  return this.dob ? Math.floor((Date.now() - this.dob) / 31557600000) : null;
});
DonorProfileSchema.set('toJSON', { virtuals: true });

module.exports = models.DonorProfile || model('DonorProfile', DonorProfileSchema);
