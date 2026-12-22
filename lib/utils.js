import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { ZodError } from 'zod';
import connectDB from '@/lib/db';
import { authOptions } from '@/lib/auth';
import AuditLog from '@/models/AuditLog';
import Notification from '@/models/Notification';
import User from '@/models/User';
import Hospital from '@/models/Hospital';

/* ---------- consistent JSON envelope ---------- */
export const ok = (data, meta, status = 200) =>
  NextResponse.json({ success: true, data, ...(meta ? { meta } : {}) }, { status });
export const fail = (message, status = 400, details) =>
  NextResponse.json({ success: false, error: { message, ...(details ? { details } : {}) } }, { status });

/* ---------- helpers ---------- */
export const ipOf = (req) => (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
export const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const makeId = (prefix) => `LL-${prefix}-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 90000) + 10000)}`;

/** Parse ?page=&limit= into skip/limit (max 50 per page). */
export function paging(req) {
  const sp = new URL(req.url).searchParams;
  const page = Math.max(1, parseInt(sp.get('page') || '1', 10));
  const limit = Math.min(50, Math.max(1, parseInt(sp.get('limit') || '10', 10)));
  return { page, limit, skip: (page - 1) * limit, sp };
}

/** Strip Mongo operators ("$gt") and HTML angle brackets from user input. */
export function sanitize(v) {
  if (typeof v === 'string') return v.replace(/[<>]/g, '').trim();
  if (Array.isArray(v)) return v.map(sanitize);
  if (v && typeof v === 'object') {
    const out = {};
    for (const [k, x] of Object.entries(v)) {
      if (k.startsWith('$') || k.includes('.')) continue;
      out[k] = sanitize(x);
    }
    return out;
  }
  return v;
}

/** Read, sanitise and validate a JSON body. Passwords and OTPs are left untouched. */
export async function body(req, schema) {
  let raw;
  try { raw = await req.json(); } catch { const e = new Error('Invalid JSON body'); e.status = 400; throw e; }
  const { password, otp, ...rest } = raw || {};
  return schema.parse({ ...sanitize(rest), ...(password !== undefined ? { password } : {}), ...(otp !== undefined ? { otp } : {}) });
}

/* ---------- tiny in-memory rate limiter (use Redis/Upstash in production) ---------- */
const hits = global._llHits || (global._llHits = new Map());
export function rateLimit(key, limit = 120, windowMs = 15 * 60 * 1000) {
  const now = Date.now();
  const list = (hits.get(key) || []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(key, list);
  return list.length <= limit;
}

/* ---------- domain helpers ---------- */
export async function audit(req, { actor, action, target, meta }) {
  await AuditLog.create({
    actor: actor?.id || actor?._id, actorName: actor?.name, action, target, ip: ipOf(req), meta,
  });
}
export async function notify(userId, { title, body: text, type = 'info', link }) {
  if (userId) await Notification.create({ user: userId, title, body: text, type, link });
}
/** The approved hospital managed by the signed-in hospital user. */
export const myHospital = (session) => Hospital.findOne({ adminUser: session.user.id, status: 'approved' });

/**
 * Wrap a route handler: rate limit → DB connect → role check → error mapping.
 * Usage: export const GET = handler(async (req, { session, params }) => ok(...), { roles: ['admin'] })
 */
export function handler(fn, { roles, limit = 120 } = {}) {
  return async (req, ctx = {}) => {
    try {
      if (!rateLimit(`${ipOf(req)}:${new URL(req.url).pathname}`, limit)) return fail('Too many requests. Please slow down.', 429);
      await connectDB();
      const session = await getServerSession(authOptions);
      if (roles) {
        // The JWT can be hours old, so re-check that the account still exists and is not blocked.
        if (!session || !(await User.exists({ _id: session.user.id, status: { $ne: 'blocked' } }))) return fail('Please sign in to continue.', 401);
        if (!roles.includes(session.user.role)) return fail('You do not have access to this resource.', 403);
      }
      return await fn(req, { ...ctx, params: await ctx.params, session });
    } catch (e) {
      if (e?.digest === "DYNAMIC_SERVER_USAGE") throw e;
      if (e instanceof ZodError) return fail('Validation failed', 422, e.flatten().fieldErrors);
      if (e?.name === 'CastError') return fail('Invalid identifier.', 400);
      if (e?.code === 11000) return fail('That record already exists or the slot is taken.', 409);
      if (e?.status) return fail(e.message, e.status);
      console.error('[api]', e);
      return fail('Something went wrong. Please try again.', 500);
    }
  };
}
