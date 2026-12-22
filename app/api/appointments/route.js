import Appointment from '@/models/Appointment';
import DonorProfile from '@/models/DonorProfile';
import Hospital from '@/models/Hospital';
import { handler, ok, fail, body, notify, audit, myHospital } from '@/lib/utils';
import { appointmentSchema } from '@/lib/schemas';
import { z } from 'zod';

export const GET = handler(async (req, { session }) => {
  if (session.user.role === 'donor') {
    const p = await DonorProfile.findOne({ user: session.user.id });
    return ok(p ? await Appointment.find({ donor: p._id }).populate('hospital', 'name city').sort('scheduledAt') : []);
  }
  const h = await myHospital(session);
  if (!h) return fail('Your hospital is not approved yet.', 403);
  return ok(await Appointment.find({ hospital: h._id }).populate({ path: 'donor', select: 'donorId', populate: { path: 'user', select: 'name' } }).sort('scheduledAt'));
}, { roles: ['donor', 'hospital'] });

export const POST = handler(async (req, { session }) => {
  const d = await body(req, appointmentSchema);
  const donor = await DonorProfile.findOne({ user: session.user.id });
  const h = await Hospital.findOne({ _id: d.hospitalId, status: 'approved' });
  if (!donor || !h) return fail('Create your pledge and choose an approved hospital first.', 400);
  const a = await Appointment.create({ donor: donor._id, hospital: h._id, scheduledAt: d.scheduledAt });
  await notify(h.adminUser, { title: 'New screening booked', body: `${session.user.name} · ${d.scheduledAt.toDateString()}`, type: 'info', link: '/hospital' });
  await audit(req, { actor: session.user, action: 'appointment.book', target: String(a._id) });
  return ok(a, null, 201);
}, { roles: ['donor'] });

export const PATCH = handler(async (req, { session }) => {
  const { id, status } = await body(req, z.object({ id: z.string().regex(/^[a-f\d]{24}$/i), status: z.enum(['in_progress', 'cleared', 'deferred', 'cancelled']) }));
  const h = await myHospital(session);
  const a = await Appointment.findOne({ _id: id, hospital: h?._id }).populate('donor');
  if (!a) return fail('Appointment not found.', 404);
  a.status = status; await a.save();
  await notify(a.donor.user, { title: 'Screening update', body: `Your screening is ${status.replace('_', ' ')}.`, type: 'info', link: '/donor' });
  return ok(a);
}, { roles: ['hospital'] });
