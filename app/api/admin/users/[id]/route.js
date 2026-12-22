import User from '@/models/User';
import { handler, ok, fail, body, audit } from '@/lib/utils';
import { adminUserActionSchema } from '@/lib/schemas';

export const PATCH = handler(async (req, { session, params }) => {
  const { action } = await body(req, adminUserActionSchema);
  const u = await User.findById(params.id);
  if (!u) return fail('User not found.', 404);
  if (u.role === 'admin') return fail('Admin accounts cannot be changed here.', 403);
  u.status = action === 'block' ? 'blocked' : 'active';
  await u.save();
  await audit(req, { actor: session.user, action: `user.${action}`, target: u.email });
  return ok(u);
}, { roles: ['admin'] });

export const DELETE = handler(async (req, { session, params }) => {
  const u = await User.findById(params.id);
  if (!u) return fail('User not found.', 404);
  if (u.role === 'admin') return fail('Admin accounts cannot be deleted.', 403);
  await u.deleteOne();
  await audit(req, { actor: session.user, action: 'user.delete', target: u.email });
  return ok({ deleted: true });
}, { roles: ['admin'] });
