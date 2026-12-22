import MatchRequest from '@/models/MatchRequest';
import RecipientProfile from '@/models/RecipientProfile';
import Organ from '@/models/Organ';
import { handler, ok, fail, body, audit, notify, myHospital } from '@/lib/utils';
import { matchStatusSchema } from '@/lib/schemas';
import { MATCH_FLOW } from '@/lib/constants';

// Move a match through: suggested → hospital_review → approved → confirmed (or rejected at any step).
export const PATCH = handler(async (req, { session, params }) => {
  const { status, note } = await body(req, matchStatusSchema);
  const m = await MatchRequest.findById(params.id);
  if (!m) return fail('Match not found.', 404);
  if (session.user.role === 'hospital') {
    const h = await myHospital(session);
    if (!h || !m.hospital.equals(h._id)) return fail('This match belongs to another hospital.', 403);
  }
  if (!MATCH_FLOW[m.status].includes(status)) return fail(`A match that is "${m.status}" cannot become "${status}".`, 409);
  // Conditional updates so that two simultaneous requests cannot both win.
  const prev = m.status;
  const moved = await MatchRequest.findOneAndUpdate({ _id: m._id, status: prev }, { status, note, decidedBy: session.user.id }, { returnDocument: 'after' });
  if (!moved) return fail('This match was just changed. Refresh and try again.', 409);
  const undo = () => MatchRequest.updateOne({ _id: m._id }, { status: prev });

  const recipient = await RecipientProfile.findById(m.recipient);
  if (!recipient) { await undo(); return fail('Recipient not found.', 404); }
  if (status === 'confirmed') {
    const organ = await Organ.findOneAndUpdate({ _id: m.organ, status: 'available', expiresAt: { $gt: new Date() } }, { status: 'allocated' });
    if (!organ) { await undo(); return fail('This organ is expired or no longer available.', 409); }
    const claimed = await RecipientProfile.findOneAndUpdate({ _id: m.recipient, status: 'waitlisted' }, { status: 'matched' });
    if (!claimed) {
      await Organ.updateOne({ _id: m.organ }, { status: 'available' });
      await undo();
      return fail('This recipient is no longer on the waiting list.', 409);
    }
    // Close other open suggestions for this organ or this recipient.
    await MatchRequest.updateMany({ $or: [{ organ: m.organ }, { recipient: m.recipient }], _id: { $ne: m._id }, status: { $in: ['suggested', 'hospital_review', 'approved'] } },
      { status: 'rejected', note: 'Organ or recipient already allocated' });
    await notify(recipient.user, { title: 'A match was confirmed for you', body: 'Your care team will contact you shortly.', type: 'match', link: '/recipient' });
  } else if (status === 'approved') {
    await notify(recipient.user, { title: 'A match is being finalised', body: 'Please keep your phone switched on.', type: 'match', link: '/recipient' });
  }
  await audit(req, { actor: session.user, action: `match.${status}`, target: String(m._id) });
  return ok(moved);
}, { roles: ['hospital', 'admin'] });
