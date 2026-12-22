import bcrypt from 'bcryptjs';
import User from '@/models/User';
import { handler, ok, fail, body, audit } from '@/lib/utils';
import { registerSchema } from '@/lib/schemas';
import { sendMail, templates } from '@/lib/mailer';

export const POST = handler(async (req) => {
  const d = await body(req, registerSchema);
  if (await User.findOne({ email: d.email.toLowerCase() })) return fail('That email is already registered.', 409);
  const user = await User.create({
    name: d.name, email: d.email, role: d.role, phone: d.phone, city: d.city,
    passwordHash: await bcrypt.hash(d.password, 12),
    status: d.role === 'hospital' ? 'pending' : 'active', // hospitals wait for admin approval
  });
  sendMail({ to: user.email, ...templates.welcome(user.name) }).catch(() => {});
  await audit(req, { actor: { id: user._id, name: user.name }, action: 'user.register', target: user.email });
  return ok({ id: user._id, role: user.role }, null, 201);
}, { limit: 20 });
