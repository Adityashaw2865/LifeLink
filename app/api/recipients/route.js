import RecipientProfile from '@/models/RecipientProfile';
import Hospital from '@/models/Hospital';
import Consent from '@/models/Consent';
import User from '@/models/User';
import { handler, ok, fail, body, paging, audit, notify, makeId, escapeRegex, ipOf, myHospital } from '@/lib/utils';
import { recipientSchema } from '@/lib/schemas';

export const GET = handler(async (req, { session }) => {
  const { page, limit, skip, sp } = paging(req);
  const f = {};
  if (session.user.role === 'hospital') { const h = await myHospital(session); if (!h) return fail('Your hospital is not approved yet.', 403); f.hospital = h._id; }
  if (sp.get('status')) f.status = sp.get('status');
  if (sp.get('organ')) f.organNeeded = sp.get('organ');
  if (sp.get('q')) {
    const users = await User.find({ role: 'recipient', name: new RegExp(escapeRegex(sp.get('q')), 'i') }).select('_id');
    f.user = { $in: users.map((u) => u._id) };
  }
  const [items, total] = await Promise.all([
    RecipientProfile.find(f).populate('user', 'name email city').sort('-urgency registeredAt').skip(skip).limit(limit),
    RecipientProfile.countDocuments(f),
  ]);
  return ok(items, { page, limit, total });
}, { roles: ['hospital', 'admin'] });

export const POST = handler(async (req, { session }) => {
  const d = await body(req, recipientSchema);
  if (await RecipientProfile.findOne({ user: session.user.id })) return fail('You already have a registration.', 409);
  const hospital = d.hospital ? await Hospital.findOne({ _id: d.hospital, status: 'approved' }) : null;
  if (d.hospital && !hospital) return fail('Choose an approved hospital.', 400);
  const p = await RecipientProfile.create({
    user: session.user.id, recipientId: makeId('RC'), dob: d.dob, weightKg: d.weightKg, bloodGroup: d.bloodGroup,
    organNeeded: d.organNeeded, urgency: d.urgency, diagnosis: d.diagnosis, hospital: hospital?._id,
    location: { city: d.city, lat: d.lat, lng: d.lng },
  });
  await Consent.create({ user: session.user.id, type: 'recipient_listing', ip: ipOf(req), text: 'Details are accurate; listing depends on hospital verification.' });
  if (hospital) await notify(hospital.adminUser, { title: 'New recipient awaiting verification', body: `${session.user.name} · ${d.organNeeded}`, type: 'approval', link: '/hospital' });
  await audit(req, { actor: session.user, action: 'recipient.register', target: p.recipientId });
  return ok(p, null, 201);
}, { roles: ['recipient'] });
