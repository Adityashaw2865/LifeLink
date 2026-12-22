const { Schema, model, models } = require('mongoose');
const { ROLES } = require('../lib/constants');

const UserSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ROLES, required: true, index: true },
  // pending = hospital awaiting admin approval; blocked = cannot sign in
  status: { type: String, enum: ['active', 'pending', 'blocked'], default: 'active', index: true },
  emailVerified: { type: Boolean, default: false },
  phone: { type: String, trim: true, index: true },
  city: { type: String, trim: true },
  otpHash: { type: String, select: false },
  otpExpires: { type: Date, select: false },
  lastLoginAt: Date,
}, { timestamps: true });

module.exports = models.User || model('User', UserSchema);
