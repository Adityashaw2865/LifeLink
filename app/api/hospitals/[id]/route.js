import Hospital from '@/models/Hospital';
import User from '@/models/User';
import { handler, ok, fail, body, audit, notify } from '@/lib/utils';
import { hospitalActionSchema } from '@/lib/schemas';
import { sendMail, templates } from '@/lib/mailer';

export const PATCH = handler(async (req, { session, params }) => {
  const { action } = await body(req, hospitalActionSchema);
  const h = await Hospital.findById(params.id);
  if (!h) return fail('Hospital not found.', 404);
  const approved = action === 'approve';
  h.status = approved ? 'approved' : 'rejected';
  await h.save();
  const owner = await User.findByIdAndUpdate(h.adminUser, { status: approved ? 'active' : 'pending' }, { returnDocument: 'after' });
  await notify(h.adminUser, { title: approved ? 'Application approved' : 'Application rejected', body: h.name, type: 'approval', link: '/hospital' });
  if (owner) sendMail({ to: owner.email, ...templates.decision(owner.name, approved) }).catch(() => {});
  await audit(req, { actor: session.user, action: `hospital.${action}`, target: h.registrationNumber });
  return ok(h);
}, { roles: ['admin'] });
