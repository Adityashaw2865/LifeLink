const { Schema, model, models } = require('mongoose');

const FAQSchema = new Schema({
  question: { type: String, required: true },
  answer: { type: String, required: true },
  order: { type: Number, default: 0, index: true },
  published: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = models.FAQ || model('FAQ', FAQSchema);
