import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import User from '@/models/User';
import { handler, ok, fail, body } from '@/lib/utils';
import { sendMail, templates } from '@/lib/mailer';
import { needs2FA } from '@/lib/auth';
import { z } from 'zod';

// Step 1 of sign-in for hospital/admin accounts: check the password, then email a 6-digit code.
export const POST = handler(async (req) => {
  const { email, password } = await body(req, z.object({ email: z.string().email(), password: z.string().min(1) }));
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  if (!user || user.status === 'blocked' || !(await bcrypt.compare(password, user.passwordHash))) return fail('Incorrect email or password.', 401);
  if (!needs2FA(user.role)) return ok({ required: false });
  const code = String(crypto.randomInt(100000, 999999));
  user.otpHash = await bcrypt.hash(code, 8);
  user.otpExpires = new Date(Date.now() + 10 * 60 * 1000);
  await user.save();
  sendMail({ to: user.email, ...templates.otp(code) }).catch(() => {});
  return ok({ required: true, ...(process.env.DEV_SHOW_OTP === 'true' ? { devOtp: code } : {}) });
}, { limit: 10 });
