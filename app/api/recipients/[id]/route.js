import RecipientProfile from '@/models/RecipientProfile';
import { handler, ok, fail, body, audit, notify, myHospital } from '@/lib/utils';
import { recipientActionSchema } from '@/lib/schemas';

// Verify a recipient (adds them to the waiting list) or cancel their request.
export const PATCH = handler(async (req, { session, params }) => {
  const d = await body(req, recipientActionSchema);
  const p = await RecipientProfile.findById(params.id);
  if (!p) return fail('Recipient not found.', 404);
  if (session.user.role === 'hospital') {
    const h = await myHospital(session);
    if (!h || (p.hospital && !p.hospital.equals(h._id))) return fail('This recipient belongs to another hospital.', 403);
    if (!p.hospital) p.hospital = h._id;
  }
  if (!['registered', 'verified', 'waitlisted'].includes(p.status)) return fail(`A request that is "${p.status}" cannot be changed.`, 409);
  if (d.action === 'verify') { p.status = 'waitlisted'; if (d.urgency) p.urgency = d.urgency; }
  else p.status = 'cancelled';
  await p.save();
  await notify(p.user, {
    title: d.action === 'verify' ? 'Your request was verified' : 'Your request was cancelled',
    body: d.action === 'verify' ? 'You are now on the waiting list.' : 'Contact your hospital for details.', type: 'approval', link: '/recipient',
  });
  await audit(req, { actor: session.user, action: `recipient.${d.action}`, target: p.recipientId });
  return ok(p);
}, { roles: ['hospital', 'admin'] });
