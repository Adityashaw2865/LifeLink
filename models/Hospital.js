const { Schema, model, models } = require('mongoose');
const { ORGANS } = require('../lib/constants');

const HospitalSchema = new Schema({
  name: { type: String, required: true, trim: true },
  adminUser: { type: Schema.Types.ObjectId, ref: 'User', index: true },
  registrationNumber: { type: String, required: true, unique: true, trim: true },
  city: { type: String, required: true, index: true },
  state: String,
  location: { lat: Number, lng: Number },
  organs: [{ type: String, enum: ORGANS }], // organs the centre can transplant
  icuBeds: Number,
  surgeons: Number,
  coordinator: { name: String, email: String, phone: String },
  logoUrl: String,
  documents: [{ type: Schema.Types.ObjectId, ref: 'Document' }],
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
}, { timestamps: true });

HospitalSchema.virtual('verified').get(function () { return this.status === 'approved'; });
HospitalSchema.set('toJSON', { virtuals: true });

module.exports = models.Hospital || model('Hospital', HospitalSchema);
