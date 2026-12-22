import Transplant from '@/models/Transplant';
import RecipientProfile from '@/models/RecipientProfile';
import { handler, ok, fail, body, audit, notify, myHospital } from '@/lib/utils';
import { transplantPatchSchema } from '@/lib/schemas';

export const PATCH = handler(async (req, { session, params }) => {
  const d = await body(req, transplantPatchSchema);
  const h = await myHospital(session);
  const t = await Transplant.findById(params.id);
  if (!t || !h || !t.hospital.equals(h._id)) return fail('Transplant not found.', 404);
  if (d.action !== 'note' && t.status !== 'scheduled') return fail(`This surgery is already ${t.status}.`, 409);
  const r = await RecipientProfile.findById(t.recipient);
  if (d.action === 'note') {
    if (!d.note) return fail('Write a note first.', 400);
    t.notes.push({ author: session.user.name, text: d.note });
  } else if (d.action === 'complete') {
    t.status = 'completed'; t.outcome = d.outcome || 'Successful'; r.status = 'recovery'; await r.save();
    await notify(r.user, { title: 'Surgery completed', body: 'Wishing you a smooth recovery.', type: 'match', link: '/recipient' });
  } else {
    t.status = 'cancelled'; r.status = 'matched'; await r.save();
    await notify(r.user, { title: 'Surgery cancelled', body: 'Your care team will reschedule.', type: 'alert', link: '/recipient' });
  }
  await t.save();
  await audit(req, { actor: session.user, action: `transplant.${d.action}`, target: String(t._id) });
  return ok(t);
}, { roles: ['hospital'] });
