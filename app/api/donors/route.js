import DonorProfile from '@/models/DonorProfile';
import User from '@/models/User';
import Consent from '@/models/Consent';
import { handler, ok, body, paging, audit, makeId, escapeRegex, ipOf } from '@/lib/utils';
import { donorSchema } from '@/lib/schemas';
import { sendMail, templates } from '@/lib/mailer';

// Hospital / admin: search donors.
export const GET = handler(async (req) => {
  const { page, limit, skip, sp } = paging(req);
  const f = {};
  if (sp.get('bloodGroup')) f.bloodGroup = sp.get('bloodGroup');
  if (sp.get('organ')) f.organs = sp.get('organ');
  if (sp.get('status')) f.status = sp.get('status');
  if (sp.get('q')) {
    const users = await User.find({ role: 'donor', name: new RegExp(escapeRegex(sp.get('q')), 'i') }).select('_id');
    f.user = { $in: users.map((u) => u._id) };
  }
  const [items, total] = await Promise.all([
    DonorProfile.find(f).populate('user', 'name email city').sort('-createdAt').skip(skip).limit(limit),
    DonorProfile.countDocuments(f),
  ]);
  return ok(items, { page, limit, total });
}, { roles: ['hospital', 'admin'] });

// Donor: create or update their own pledge.
export const POST = handler(async (req, { session }) => {
  const d = await body(req, donorSchema);
  const payload = {
    dob: d.dob, gender: d.gender, bloodGroup: d.bloodGroup, weightKg: d.weightKg, hla: d.hla, conditions: d.conditions,
    organs: d.organs, donationType: d.donationType, nextOfKin: d.nextOfKin, location: { city: d.city, lat: d.lat, lng: d.lng },
  };
  const existing = await DonorProfile.findOne({ user: session.user.id });
  const profile = existing
    ? await DonorProfile.findByIdAndUpdate(existing._id, payload, { returnDocument: 'after' })
    : await DonorProfile.create({ ...payload, user: session.user.id, donorId: makeId('DN') });
  await Consent.create({
    user: session.user.id, type: 'donation_pledge', signature: d.signature, ip: ipOf(req),
    text: 'I voluntarily pledge the selected organs, as permitted under THOTA 1994.',
  });
  if (d.nextOfKin.email) sendMail({ to: d.nextOfKin.email, ...templates.family(session.user.name, d.nextOfKin.name) }).catch(() => {});
  await audit(req, { actor: session.user, action: existing ? 'donor.update' : 'donor.pledge', target: profile.donorId });
  return ok(profile, null, existing ? 200 : 201);
}, { roles: ['donor'] });
