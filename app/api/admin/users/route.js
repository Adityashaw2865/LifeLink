import User from '@/models/User';
import { handler, ok, paging, escapeRegex } from '@/lib/utils';

export const GET = handler(async (req) => {
  const { page, limit, skip, sp } = paging(req);
  const f = {};
  if (sp.get('role')) f.role = sp.get('role');
  if (sp.get('status')) f.status = sp.get('status');
  if (sp.get('q')) { const re = new RegExp(escapeRegex(sp.get('q')), 'i'); f.$or = [{ name: re }, { email: re }, { city: re }]; }
  const [items, total] = await Promise.all([User.find(f).sort('-createdAt').skip(skip).limit(limit), User.countDocuments(f)]);
  return ok(items, { page, limit, total });
}, { roles: ['admin'] });
