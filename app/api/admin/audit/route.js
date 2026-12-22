import AuditLog from '@/models/AuditLog';
import { handler, ok, paging } from '@/lib/utils';

export const GET = handler(async (req) => {
  const { page, limit, skip, sp } = paging(req);
  const f = sp.get('action') ? { action: new RegExp(`^${sp.get('action').replace(/[^\w.]/g, '')}`) } : {};
  const [items, total] = await Promise.all([AuditLog.find(f).sort('-createdAt').skip(skip).limit(limit), AuditLog.countDocuments(f)]);
  return ok(items, { page, limit, total });
}, { roles: ['admin'] });
