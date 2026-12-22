import Organ from '@/models/Organ';
import DonorProfile from '@/models/DonorProfile';
import { handler, ok, fail, body, audit, myHospital } from '@/lib/utils';
import { organSchema } from '@/lib/schemas';

// Organ availability log of the signed-in hospital.
export const GET = handler(async (req, { session }) => {
  const h = await myHospital(session);
  if (!h) return fail('Your hospital is not approved yet.', 403);
  await Organ.updateMany({ hospital: h._id, status: 'available', expiresAt: { $lte: new Date() } }, { status: 'expired' });
  return ok(await Organ.find({ hospital: h._id }).populate({ path: 'donor', select: 'donorId bloodGroup' }).sort('-createdAt').limit(100));
}, { roles: ['hospital'] });

export const POST = handler(async (req, { session }) => {
  const h = await myHospital(session);
  if (!h) return fail('Your hospital is not approved yet.', 403);
  const d = await body(req, organSchema);
  const donor = await DonorProfile.findById(d.donorId);
  if (!donor) return fail('Donor not found.', 404);
  if (donor.status === 'withdrawn' || !donor.organs.includes(d.type)) return fail('This donor has not pledged that organ.', 409);
  const organ = await Organ.create({
    type: d.type, donor: donor._id, hospital: h._id, viabilityHours: d.viabilityHours,
    expiresAt: new Date(Date.now() + d.viabilityHours * 36e5),
  });
  await audit(req, { actor: session.user, action: 'organ.log', target: `${d.type}:${donor.donorId}` });
  return ok(organ, null, 201);
}, { roles: ['hospital'] });
