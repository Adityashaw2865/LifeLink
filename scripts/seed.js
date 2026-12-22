/**
 * Seed demo data:  npm run seed
 * Creates 1 admin, 5 hospitals, 30 donors, 20 recipients, organs, matches, articles, stories, FAQs and notifications.
 * WARNING: it empties these collections first. Only run it against a demo database.
 */
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

// Minimal .env loader so `node scripts/seed.js` works without extra tooling.
for (const f of ['.env.local', '.env']) {
  const p = path.join(__dirname, '..', f);
  if (fs.existsSync(p)) for (const line of fs.readFileSync(p, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
const M = (n) => require(`../models/${n}`);
const { rankMatches } = require('../lib/matching');
const [User, Donor, Recipient, Hospital, Organ, Match, Appt, Transplant, Notification, Message, Article, Story, FAQ, Audit, Doc, Consent] =
  ['User', 'DonorProfile', 'RecipientProfile', 'Hospital', 'Organ', 'MatchRequest', 'Appointment', 'Transplant', 'Notification', 'Message', 'Article', 'Story', 'FAQ', 'AuditLog', 'Document', 'Consent'].map(M);

let seed = 42; // deterministic pseudo-random so every run produces the same demo data
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = (a) => a[Math.floor(rnd() * a.length)];
const between = (a, b) => Math.floor(a + rnd() * (b - a + 1));
const daysAgo = (n) => new Date(Date.now() - n * 864e5);

const CITIES = {
  Kolkata: [22.5726, 88.3639], Howrah: [22.5958, 88.2636], Durgapur: [23.5204, 87.3119], Siliguri: [26.7271, 88.3953],
  Patna: [25.5941, 85.1376], Bhubaneswar: [20.2961, 85.8245], Guwahati: [26.1445, 91.7362], Ranchi: [23.3441, 85.3096],
};
const FIRST = ['Ananya', 'Rahul', 'Priya', 'Arjun', 'Sneha', 'Amit', 'Riya', 'Sourav', 'Meera', 'Karan', 'Isha', 'Dev', 'Tanvi', 'Rohan', 'Nisha'];
const LAST = ['Das', 'Sen', 'Roy', 'Ghosh', 'Basu', 'Paul', 'Saha', 'Nandi', 'Dutta', 'Bose', 'Mukherjee', 'Banerjee'];
const BLOOD = ['O+', 'O+', 'A+', 'B+', 'AB+', 'O-', 'A-', 'B-', 'A+', 'B+'];
const ORG = ['kidney', 'kidney', 'kidney', 'liver', 'liver', 'heart', 'lungs', 'cornea'];
const name = (i) => `${FIRST[i % FIRST.length]} ${LAST[(i * 5) % LAST.length]}`;

async function main() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not set (see .env.example)');
  await mongoose.connect(process.env.MONGODB_URI);
  await Promise.all([User, Donor, Recipient, Hospital, Organ, Match, Appt, Transplant, Notification, Message, Article, Story, FAQ, Audit, Doc, Consent].map((m) => m.deleteMany({})));
  const passwordHash = bcrypt.hashSync('Demo@1234', 10);
  const mk = (data) => User.create({ passwordHash, emailVerified: true, ...data });

  // ---- admin ----
  const admin = await mk({ name: 'Super Admin', email: 'admin@lifelink.demo', role: 'admin' });

  // ---- 5 hospitals (each with a hospital user) ----
  const HOSP = [
    ['Apollo Gleneagles Hospital', 'Kolkata', 'WB-TC-1001', ['kidney', 'liver', 'heart', 'cornea']],
    ['SSKM Hospital', 'Kolkata', 'WB-TC-1002', ['kidney', 'cornea', 'liver']],
    ['Lifeline Multispeciality', 'Durgapur', 'WB-TC-1840', ['kidney', 'cornea']],
    ['Greenfield Medical', 'Bhubaneswar', 'OD-TC-0567', ['kidney', 'liver', 'heart', 'lungs']],
    ['Sunrise Transplant Centre', 'Guwahati', 'AS-TC-0722', ['liver', 'kidney', 'cornea']],
  ];
  const hospitals = [];
  for (let i = 0; i < HOSP.length; i++) {
    const [hn, city, reg, organs] = HOSP[i];
    const u = await mk({ name: `${hn} Admin`, email: `hospital${i + 1}@lifelink.demo`, role: 'hospital', city, phone: `9831${String(i).padStart(6, '0')}` });
    hospitals.push(await Hospital.create({
      name: hn, adminUser: u._id, registrationNumber: reg, city, state: city === 'Kolkata' || city === 'Durgapur' ? 'West Bengal' : city === 'Guwahati' ? 'Assam' : 'Odisha',
      location: { lat: CITIES[city][0], lng: CITIES[city][1] }, organs, icuBeds: between(12, 40), surgeons: between(3, 10),
      coordinator: { name: `Dr. ${pick(LAST)}`, email: `coordinator${i + 1}@lifelink.demo` }, status: 'approved',
    }));
  }
  // one hospital still waiting for approval, so the admin queue has something to review
  const pu = await mk({ name: 'City Care Admin', email: 'pending.hospital@lifelink.demo', role: 'hospital', city: 'Siliguri', status: 'pending' });
  await Hospital.create({ name: 'City Care Hospital', adminUser: pu._id, registrationNumber: 'WB-TC-2291', city: 'Siliguri', location: { lat: 26.7271, lng: 88.3953 }, organs: ['cornea', 'kidney'], status: 'pending', coordinator: { name: 'Dr. Mitra', email: 'mitra@lifelink.demo' } });

  // ---- 30 donors ----
  const cityNames = Object.keys(CITIES);
  const donors = [];
  for (let i = 1; i <= 30; i++) {
    const city = cityNames[i % cityNames.length];
    const u = await mk({ name: name(i), email: `donor${i}@lifelink.demo`, role: 'donor', city, phone: i >= 29 ? '9830099999' : `98300${String(10000 + i)}` }); // donors 29 & 30 share a phone → fraud flag
    donors.push(await Donor.create({
      user: u._id, donorId: `LL-DN-2026-${String(10000 + i)}`, dob: new Date(1960 + between(0, 38), between(0, 11), between(1, 28)),
      gender: pick(['male', 'female']), bloodGroup: pick(BLOOD), weightKg: between(48, 92), organs: [...new Set([pick(ORG), pick(ORG)])],
      donationType: 'deceased', nextOfKin: { name: name(i + 3), relation: pick(['Spouse', 'Parent', 'Sibling']), phone: `97000${String(10000 + i)}` },
      location: { city, lat: CITIES[city][0], lng: CITIES[city][1] }, status: i % 7 === 0 ? 'pending' : 'verified',
    }));
  }

  // ---- 20 recipients (most waitlisted, a few at other stages) ----
  const recipients = [];
  for (let i = 1; i <= 20; i++) {
    const city = cityNames[i % cityNames.length];
    const u = await mk({ name: name(i + 40), email: `recipient${i}@lifelink.demo`, role: 'recipient', city, phone: `98310${String(10000 + i)}` });
    recipients.push(await Recipient.create({
      user: u._id, recipientId: `LL-RC-2026-${String(20000 + i)}`, dob: new Date(1955 + between(0, 45), between(0, 11), between(1, 28)),
      weightKg: between(45, 95), bloodGroup: pick(BLOOD), organNeeded: pick(ORG), urgency: between(1, 5),
      diagnosis: pick(['End-stage renal disease', 'Chronic liver failure', 'Cardiomyopathy', 'Pulmonary fibrosis', 'Corneal opacity']),
      hospital: hospitals[i % hospitals.length]._id, location: { city, lat: CITIES[city][0], lng: CITIES[city][1] },
      status: i <= 3 ? 'registered' : 'waitlisted', registeredAt: daysAgo(between(20, 700)),
    }));
  }

  // ---- organs in hospital inventories ----
  const organs = [];
  for (let i = 0; i < 6; i++) {
    const d = donors[i], h = hospitals[i % hospitals.length], type = d.organs[0], hrs = pick([12, 24, 36, 72]);
    organs.push(await Organ.create({ type, donor: d._id, hospital: h._id, viabilityHours: hrs, expiresAt: new Date(Date.now() + hrs * 36e5), status: 'available' }));
  }

  // ---- sample matches, generated by the real matching engine ----
  const toEngine = (r) => ({ ...r.toObject(), age: Math.floor((Date.now() - r.dob) / 31557600000), _id: r._id });
  for (const organ of organs.slice(0, 4)) {
    const d = donors.find((x) => x._id.equals(organ.donor));
    const donor = { bloodGroup: d.bloodGroup, organ: organ.type, age: d.age, weightKg: d.weightKg, location: d.location };
    const pool = recipients.filter((r) => r.status === 'waitlisted' && r.organNeeded === organ.type).map(toEngine);
    const { ranked } = rankMatches(donor, pool);
    for (const [k, x] of ranked.slice(0, 2).entries()) {
      await Match.create({ organ: organ._id, recipient: x.recipient._id, hospital: organ.hospital, score: x.total, breakdown: x.breakdown, status: k === 0 ? 'hospital_review' : 'suggested' });
    }
  }

  // ---- appointments ----
  for (let i = 0; i < 4; i++) await Appt.create({ donor: donors[i]._id, hospital: hospitals[0]._id, scheduledAt: new Date(Date.now() + (i + 2) * 864e5), status: 'booked' });

  // ---- content: articles, stories, FAQs ----
  const ART = require('./seed-content');
  for (const a of ART.articles) await Article.create({ ...a, slug: a.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') });
  for (const s of ART.stories) await Story.create(s);
  for (const [i, f] of ART.faqs.entries()) await FAQ.create({ ...f, order: i });

  // ---- notifications + a few audit rows ----
  const note = (u, title, body, type = 'info') => Notification.create({ user: u._id || u, title, body, type });
  await note(admin, 'Hospital application pending', 'City Care Hospital is waiting for review', 'approval');
  await note(admin, 'Duplicate phone detected', 'Two donor accounts share one phone number', 'alert');
  await note(hospitals[0].adminUser, 'New match suggested', 'Kidney match is waiting for review', 'match');
  await note(donors[0].user, 'Pledge verified', 'Your documents were approved', 'approval');
  await note(recipients[5].user, 'You are on the waiting list', 'Your request was verified', 'approval');
  await Audit.create({ actor: admin._id, actorName: admin.name, action: 'seed', target: 'demo data', ip: '127.0.0.1' });

  console.log('\n✔ Seeded: 1 admin, %d hospitals (+1 pending), %d donors, %d recipients, %d organs, %d matches, %d articles',
    hospitals.length, donors.length, recipients.length, organs.length, await Match.countDocuments(), ART.articles.length);
  console.log('\nDemo logins (password for all: Demo@1234)');
  console.log('  admin      admin@lifelink.demo');
  console.log('  hospital   hospital1@lifelink.demo  (… hospital5)');
  console.log('  donor      donor1@lifelink.demo     (… donor30)');
  console.log('  recipient  recipient5@lifelink.demo (… recipient20 are waitlisted)\n');
  await mongoose.disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
