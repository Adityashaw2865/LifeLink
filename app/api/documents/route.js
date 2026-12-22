import Document from '@/models/Document';
import { handler, ok, fail, body, audit } from '@/lib/utils';
import { z } from 'zod';

const ROLES = ['donor', 'recipient', 'hospital', 'admin'];
const schema = z.object({
  kind: z.enum(['id_proof', 'medical_report', 'referral', 'licence', 'registration', 'logo']),
  url: z.string().url().startsWith('https://res.cloudinary.com/'), publicId: z.string().optional(), filename: z.string().optional(),
});

// After a file is uploaded to Cloudinary, the browser registers its URL here.
export const POST = handler(async (req, { session }) => {
  const d = await body(req, schema);
  const doc = await Document.create({ ...d, owner: session.user.id });
  await audit(req, { actor: session.user, action: 'document.upload', target: d.kind });
  return ok(doc, null, 201);
}, { roles: ROLES });

export const GET = handler(async (req, { session }) => {
  const f = session.user.role === 'admin' ? {} : { owner: session.user.id };
  return ok(await Document.find(f).sort('-createdAt').limit(100));
}, { roles: ROLES });

// Admin: verify or reject a document.
export const PATCH = handler(async (req, { session }) => {
  const { id, status } = await body(req, z.object({ id: z.string().regex(/^[a-f\d]{24}$/i), status: z.enum(['verified', 'rejected']) }));
  const doc = await Document.findByIdAndUpdate(id, { status, reviewedBy: session.user.id }, { returnDocument: 'after' });
  if (!doc) return fail('Document not found.', 404);
  await audit(req, { actor: session.user, action: `document.${status}`, target: String(doc._id) });
  return ok(doc);
}, { roles: ['admin'] });
