const { Schema, model, models } = require('mongoose');

const ArticleSchema = new Schema({
  title: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, index: true },
  category: { type: String, required: true, index: true },
  summary: String,
  body: [String], // paragraphs
  readMinutes: { type: Number, default: 3 },
  published: { type: Boolean, default: true, index: true },
}, { timestamps: true });

ArticleSchema.index({ title: 'text', summary: 'text', body: 'text' });

module.exports = models.Article || model('Article', ArticleSchema);
