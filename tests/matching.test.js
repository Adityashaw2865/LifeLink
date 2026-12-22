const test = require('node:test');
const assert = require('node:assert');
const { WEIGHTS, bloodCompatible, scorePair, rankMatches } = require('../lib/matching');

const daysAgo = (n) => new Date(Date.now() - n * 864e5);
const donor = { bloodGroup: 'O+', organ: 'kidney', age: 34, weightKg: 72 };
const rec = (o = {}) => ({ bloodGroup: 'O+', organNeeded: 'kidney', urgency: 3, registeredAt: daysAgo(100),
  age: 40, weightKg: 70, distanceKm: 20, ...o });

test('weights add up to 1', () => {
  assert.ok(Math.abs(Object.values(WEIGHTS).reduce((a, b) => a + b, 0) - 1) < 1e-9);
});
test('O- is a universal donor and AB+ a universal recipient', () => {
  for (const g of ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']) assert.ok(bloodCompatible('O-', g));
  for (const g of ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']) assert.ok(bloodCompatible(g, 'AB+'));
});
test('incompatible pairs are rejected (ABO only)', () => {
  assert.equal(bloodCompatible('A+', 'B+'), false);
  assert.equal(bloodCompatible('B+', 'O+'), false);
  assert.equal(bloodCompatible('O+', 'A-'), true); // Rh does not block organ matches
});
test('organ mismatch and blood mismatch make a pair ineligible', () => {
  assert.equal(scorePair(donor, rec({ organNeeded: 'liver' })).eligible, false);
  assert.equal(scorePair({ ...donor, bloodGroup: 'A+' }, rec({ bloodGroup: 'B+' })).reason, 'blood_group');
});
test('scores stay between 0 and 100 and include a breakdown', () => {
  const s = scorePair(donor, rec());
  assert.ok(s.total >= 0 && s.total <= 100);
  assert.deepEqual(Object.keys(s.breakdown).sort(), ['distance', 'fit', 'hla', 'urgency', 'wait']);
});
test('higher urgency and longer wait rank first', () => {
  const { ranked, excluded } = rankMatches({ ...donor, bloodGroup: 'A+' }, [
    rec({ _id: 'low', bloodGroup: 'A+', urgency: 1, registeredAt: daysAgo(30) }),
    rec({ _id: 'critical', bloodGroup: 'A+', urgency: 5, registeredAt: daysAgo(400) }),
    rec({ _id: 'wrong-blood', bloodGroup: 'B+' }),
  ]);
  assert.equal(ranked[0].recipient._id, 'critical');
  assert.equal(excluded, 1);
});
test('a nearer recipient beats a distant one when everything else is equal', () => {
  const { ranked } = rankMatches(donor, [rec({ _id: 'far', distanceKm: 240 }), rec({ _id: 'near', distanceKm: 5 })]);
  assert.equal(ranked[0].recipient._id, 'near');
});
