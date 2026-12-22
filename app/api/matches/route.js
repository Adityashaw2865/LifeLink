import Organ from '@/models/Organ';
import MatchRequest from '@/models/MatchRequest';
import RecipientProfile from '@/models/RecipientProfile';
import { handler, ok, fail, body, audit, myHospital } from '@/lib/utils';
import { matchCreateSchema } from '@/lib/schemas';
import { rankMatches, scorePair } from '@/lib/matching';

const ageOf = (dob) => Math.floor((Date.now() - new Date(dob)) / 31557600000);

/** Build the plain objects the (pure) matching engine expects. */
async function loadPair(organId, session) {
  const organ = await Organ.findById(organId).populate('donor').populate('hospital');
  if (!organ) return { error: ['Organ not found.', 404] };
  if (session.user.role === 'hospital') {
    const h = await myHospital(session);
    if (!h || !organ.hospital._id.equals(h._id)) return { error: ['This organ belongs to another hospital.', 403] };
  }
  const d = organ.donor;
  const donor = {
    bloodGroup: d.bloodGroup, organ: organ.type, age: ageOf(d.dob), weightKg: d.weightKg, hla: d.hla,
    location: d.location?.lat != null ? d.location : organ.hospital.location,
  };
  return { organ, donor };
}
const toEngine = (r) => ({
  _id: r._id, name: r.user?.name, bloodGroup: r.bloodGroup, organNeeded: r.organNeeded, urgency: r.urgency,
  registeredAt: r.registeredAt, age: ageOf(r.dob), weightKg: r.weightKg, hla: r.hla, location: r.location, recipientId: r.recipientId,
});

// GET /api/matches?organId=…  → ranked compatible recipients with the full score breakdown.
// GET /api/matches            → the hospital's existing match requests.
export const GET = handler(async (req, { session }) => {
  const organId = new URL(req.url).searchParams.get('organId');
  if (!organId) {
    const f = {};
    if (session.user.role === 'hospital') { const h = await myHospital(session); if (!h) return fail('Your hospital is not approved yet.', 403); f.hospital = h._id; }
    return ok(await MatchRequest.find(f).populate('organ', 'type status').populate({ path: 'recipient', select: 'recipientId organNeeded', populate: { path: 'user', select: 'name' } }).sort('-createdAt').limit(100));
  }
  const { organ, donor, error } = await loadPair(organId, session);
  if (error) return fail(...error);
  const candidates = await RecipientProfile.find({ status: 'waitlisted', organNeeded: organ.type }).populate('user', 'name').lean();
  const { ranked, excluded } = rankMatches(donor, candidates.map(toEngine));
  return ok(ranked.map((x) => ({
    recipientId: x.recipient._id, name: x.recipient.name, code: x.recipient.recipientId, bloodGroup: x.recipient.bloodGroup,
    urgency: x.recipient.urgency, score: x.total, breakdown: x.breakdown, waitDays: x.waitDays, distanceKm: x.distanceKm,
  })), { excluded, organ: { id: organ._id, type: organ.type, hoursLeft: organ.hoursLeft } });
}, { roles: ['hospital', 'admin'] });

// Create a suggestion. The score is always recomputed on the server, never trusted from the client.
export const POST = handler(async (req, { session }) => {
  const d = await body(req, matchCreateSchema);
  const { organ, donor, error } = await loadPair(d.organId, session);
  if (error) return fail(...error);
  if (organ.status !== 'available' || organ.expiresAt <= new Date()) return fail('This organ is no longer available.', 409);
  const rec = await RecipientProfile.findById(d.recipientId).populate('user', 'name').lean();
  if (!rec || rec.status !== 'waitlisted') return fail('Recipient is not on the waiting list.', 400);
  const s = scorePair(donor, toEngine(rec));
  if (!s.eligible) return fail('This pair is not compatible (' + s.reason.replace('_', ' ') + ').', 400);
  const m = await MatchRequest.create({ organ: organ._id, recipient: rec._id, hospital: organ.hospital._id, score: s.total, breakdown: s.breakdown });
  await audit(req, { actor: session.user, action: 'match.suggest', target: String(m._id), meta: { score: s.total } });
  return ok(m, null, 201);
}, { roles: ['hospital', 'admin'] });
