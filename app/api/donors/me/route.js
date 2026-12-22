import DonorProfile from '@/models/DonorProfile';
import { handler, ok, fail, body, audit } from '@/lib/utils';
import { donorPatchSchema } from '@/lib/schemas';

export const GET = handler(async (req, { session }) => {
  const p = await DonorProfile.findOne({ user: session.user.id });
  return p ? ok(p) : fail('No pledge yet.', 404);
}, { roles: ['donor'] });

export const PATCH = handler(async (req, { session }) => {
  const d = await body(req, donorPatchSchema);
  const p = await DonorProfile.findOneAndUpdate({ user: session.user.id }, d, { returnDocument: 'after' });
  if (!p) return fail('No pledge yet.', 404);
  await audit(req, { actor: session.user, action: 'donor.update', target: p.donorId });
  return ok(p);
}, { roles: ['donor'] });

// Withdraw the pledge (kept for the audit trail, never hard-deleted).
export const DELETE = handler(async (req, { session }) => {
  const p = await DonorProfile.findOneAndUpdate({ user: session.user.id }, { status: 'withdrawn' }, { returnDocument: 'after' });
  if (!p) return fail('No pledge yet.', 404);
  await audit(req, { actor: session.user, action: 'donor.withdraw', target: p.donorId });
  return ok(p);
}, { roles: ['donor'] });
