/**
 * LifeLink matching engine – a pure, side-effect-free module.
 * It never touches the database, so it can be unit tested (see /tests).
 *
 * Step 1 (hard filters): the organ type must match and the blood groups must be compatible.
 * Step 2 (soft score, 0–100): weighted sum of urgency, waiting time, distance,
 *         age/size fit and (optional) HLA similarity.
 *
 * donor:     { bloodGroup, organ, age, weightKg, hla?: string[], location?: {lat,lng} }
 * recipient: { bloodGroup, organNeeded, urgency (1-5), registeredAt (Date), age, weightKg,
 *              hla?: string[], location?: {lat,lng}, distanceKm?: number }
 */
const WEIGHTS = { urgency: 0.3, wait: 0.25, distance: 0.2, fit: 0.15, hla: 0.1 };
const clamp = (n, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));

/** ABO compatibility. Rh is not used to filter solid-organ matches. */
function bloodCompatible(donor, recipient) {
  const abo = (g) => g.replace(/[+-]/, '');
  const d = abo(donor), r = abo(recipient);
  return d === 'O' || r === 'AB' || d === r; // O gives to all, AB receives from all
}

/** Great-circle distance in km (haversine). */
function distanceKm(a, b) {
  if (!a || !b || a.lat == null || b.lat == null) return null;
  const rad = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** Fraction of shared HLA antigens (0–100). Neutral 50 when data is missing. */
function hlaScore(a, b) {
  if (!a || !b || !a.length || !b.length) return 50;
  const shared = a.filter((x) => b.includes(x)).length;
  return (shared / Math.max(a.length, b.length)) * 100;
}

function scorePair(donor, recipient, now = new Date()) {
  if (donor.organ !== recipient.organNeeded) return { eligible: false, reason: 'organ_mismatch' };
  if (!bloodCompatible(donor.bloodGroup, recipient.bloodGroup)) return { eligible: false, reason: 'blood_group' };

  const waitDays = Math.max(0, (now - new Date(recipient.registeredAt)) / 864e5);
  const km = recipient.distanceKm ?? distanceKm(donor.location, recipient.location);
  const ageGap = Math.abs((donor.age ?? 40) - (recipient.age ?? 40));
  const kgGap = Math.abs((donor.weightKg ?? 70) - (recipient.weightKg ?? 70));

  const parts = {
    urgency: clamp((recipient.urgency / 5) * 100),
    wait: clamp((waitDays / 730) * 100), // two years on the list = full marks
    distance: km == null ? 50 : clamp(100 - km / 2.5), // 250 km or more = zero
    fit: clamp((clamp(100 - ageGap * 2) + clamp(100 - kgGap * 2.5)) / 2),
    hla: hlaScore(donor.hla, recipient.hla),
  };
  const total = Object.keys(WEIGHTS).reduce((sum, k) => sum + parts[k] * WEIGHTS[k], 0);
  return {
    eligible: true,
    total: Math.round(total * 10) / 10,
    breakdown: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, Math.round(v * 10) / 10])),
    waitDays: Math.round(waitDays),
    distanceKm: km == null ? null : Math.round(km),
  };
}

/** Score every recipient and return them best-first, plus how many were filtered out. */
function rankMatches(donor, recipients, now = new Date()) {
  const results = recipients.map((r) => ({ recipient: r, ...scorePair(donor, r, now) }));
  const eligible = results.filter((x) => x.eligible)
    .sort((a, b) => b.total - a.total || b.waitDays - a.waitDays);
  return { ranked: eligible, excluded: results.length - eligible.length };
}

module.exports = { WEIGHTS, bloodCompatible, distanceKm, hlaScore, scorePair, rankMatches };
