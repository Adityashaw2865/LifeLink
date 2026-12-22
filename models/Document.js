const { Schema, model, models } = require('mongoose');

// Metadata for a file stored on Cloudinary (ID proofs, medical reports, licences, logos).
const DocumentSchema = new Schema({
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  kind: { type: String, enum: ['id_proof', 'medical_report', 'referral', 'licence', 'registration', 'logo'], required: true },
  filename: String,
  url: { type: String, required: true },
  publicId: String,
  status: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending', index: true },
  reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

module.exports = models.Document || model('Document', DocumentSchema);
