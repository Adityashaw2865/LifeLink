import Transplant from '@/models/Transplant';
import MatchRequest from '@/models/MatchRequest';
import RecipientProfile from '@/models/RecipientProfile';
import { handler, ok, fail, body, audit, notify, myHospital } from '@/lib/utils';
import { transplantSchema } from '@/lib/schemas';

export const GET = handler(async (req, { session }) => {
  const f = {};
  if (session.user.role === 'hospital') { const h = await myHospital(session); if (!h) return fail('Your hospital is not approved yet.', 403); f.hospital = h._id; }
  return ok(await Transplant.find(f).populate({ path: 'recipient', select: 'recipientId organNeeded', populate: { path: 'user', select: 'name' } }).sort('scheduledAt').limit(200));
}, { roles: ['hospital', 'admin'] });

// Schedule surgery for a confirmed match. The unique index on (hospital, theatre, time) blocks double booking.
export const POST = handler(async (req, { session }) => {
  const h = await myHospital(session);
  if (!h) return fail('Your hospital is not approved yet.', 403);
  const d = await body(req, transplantSchema);
  const m = await MatchRequest.findById(d.matchId);
  if (!m || m.status !== 'confirmed' || !m.hospital.equals(h._id)) return fail('Only confirmed matches of your hospital can be scheduled.', 400);
  const data = { recipient: m.recipient, hospital: h._id, surgeon: d.surgeon, theatre: d.theatre, scheduledAt: d.scheduledAt };
  const t = (await Transplant.findOneAndUpdate({ match: m._id, status: 'cancelled' }, { ...data, status: 'scheduled' }, { returnDocument: 'after' }))
    || (await Transplant.create({ match: m._id, ...data }));
  const r = await RecipientProfile.findByIdAndUpdate(m.recipient, { status: 'surgery' });
  await notify(r.user, { title: 'Surgery scheduled', body: d.scheduledAt.toDateString(), type: 'match', link: '/recipient' });
  await audit(req, { actor: session.user, action: 'transplant.schedule', target: String(t._id) });
  return ok(t, null, 201);
}, { roles: ['hospital'] });
