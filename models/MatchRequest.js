const { Schema, model, models } = require('mongoose');
const { MATCH_STATUS } = require('../lib/constants');

const MatchRequestSchema = new Schema({
  organ: { type: Schema.Types.ObjectId, ref: 'Organ', required: true, index: true },
  recipient: { type: Schema.Types.ObjectId, ref: 'RecipientProfile', required: true, index: true },
  hospital: { type: Schema.Types.ObjectId, ref: 'Hospital', required: true, index: true },
  score: { type: Number, required: true },
  breakdown: { urgency: Number, wait: Number, distance: Number, fit: Number, hla: Number },
  status: { type: String, enum: MATCH_STATUS, default: 'suggested', index: true },
  decidedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  note: String,
}, { timestamps: true });

MatchRequestSchema.index({ organ: 1, recipient: 1 }, { unique: true }); // no duplicate suggestions

module.exports = models.MatchRequest || model('MatchRequest', MatchRequestSchema);
