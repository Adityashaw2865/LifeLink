const { Schema, model, models } = require('mongoose');

const TransplantSchema = new Schema({
  match: { type: Schema.Types.ObjectId, ref: 'MatchRequest', required: true, unique: true },
  recipient: { type: Schema.Types.ObjectId, ref: 'RecipientProfile', required: true, index: true },
  hospital: { type: Schema.Types.ObjectId, ref: 'Hospital', required: true, index: true },
  surgeon: { type: String, required: true },
  theatre: { type: String, required: true },
  scheduledAt: { type: Date, required: true, index: true },
  status: { type: String, enum: ['scheduled', 'completed', 'cancelled'], default: 'scheduled', index: true },
  outcome: String,
  notes: [{ author: String, text: String, at: { type: Date, default: Date.now } }], // case notes
}, { timestamps: true });

// A theatre can only be booked once at any given time.
TransplantSchema.index({ hospital: 1, theatre: 1, scheduledAt: 1 }, { unique: true });

module.exports = models.Transplant || model('Transplant', TransplantSchema);
