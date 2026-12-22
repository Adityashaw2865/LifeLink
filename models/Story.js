const { Schema, model, models } = require('mongoose');

const StorySchema = new Schema({
  name: { type: String, required: true },
  role: String,
  quote: { type: String, required: true },
  published: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = models.Story || model('Story', StorySchema);
