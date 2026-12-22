const { Schema, model, models } = require('mongoose');

const AppointmentSchema = new Schema({
  donor: { type: Schema.Types.ObjectId, ref: 'DonorProfile', required: true, index: true },
  hospital: { type: Schema.Types.ObjectId, ref: 'Hospital', required: true, index: true },
  scheduledAt: { type: Date, required: true, index: true },
  status: { type: String, enum: ['booked', 'in_progress', 'cleared', 'deferred', 'cancelled'], default: 'booked' },
  notes: String,
}, { timestamps: true });

module.exports = models.Appointment || model('Appointment', AppointmentSchema);
