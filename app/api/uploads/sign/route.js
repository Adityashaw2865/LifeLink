import crypto from 'crypto';
import { handler, ok, fail } from '@/lib/utils';

// Returns a signed upload payload so the browser can upload straight to Cloudinary.
// The API secret never leaves the server.
export const POST = handler(async (req) => {
  const secret = process.env.CLOUDINARY_API_SECRET;
  if (!secret) return fail('Cloudinary is not configured on the server.', 503);
  const { kind = 'misc' } = await req.json().catch(() => ({}));
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = `lifelink/${String(kind).replace(/[^a-z_]/g, '')}`;
  const signature = crypto.createHash('sha1').update(`folder=${folder}&timestamp=${timestamp}${secret}`).digest('hex');
  return ok({ signature, timestamp, folder, apiKey: process.env.CLOUDINARY_API_KEY, cloudName: process.env.CLOUDINARY_CLOUD_NAME });
}, { roles: ['donor', 'recipient', 'hospital', 'admin'], limit: 30 });
