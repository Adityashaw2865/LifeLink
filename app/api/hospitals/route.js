import Hospital from '@/models/Hospital';
import User from '@/models/User';
import { handler, ok, fail, body, paging, audit, notify, escapeRegex } from '@/lib/utils';
import { hospitalSchema } from '@/lib/schemas';

// Public: approved hospitals (admins may pass ?all=1 to include pending ones).
export const GET = handler(async (req, { session }) => {
  const { page, limit, skip, sp } = paging(req);
  const f = {};
  if (!(session?.user.role === 'admin' && sp.get('all'))) f.status = 'approved';
  if (sp.get('city')) f.city = new RegExp(`^${escapeRegex(sp.get('city'))}$`, 'i');
  if (sp.get('organ')) f.organs = sp.get('organ');
  if (sp.get('q')) f.name = new RegExp(escapeRegex(sp.get('q')), 'i');
  const [items, total] = await Promise.all([Hospital.find(f).sort('name').skip(skip).limit(limit), Hospital.countDocuments(f)]);
  return ok(items, { page, limit, total });
});

// A hospital user submits the registration form; an admin approves it later.
export const POST = handler(async (req, { session }) => {
  const d = await body(req, hospitalSchema);
  if (await Hospital.findOne({ adminUser: session.user.id })) return fail('You already submitted a hospital.', 409);
  const h = await Hospital.create({
    name: d.name, registrationNumber: d.registrationNumber, city: d.city, state: d.state, organs: d.organs,
    icuBeds: d.icuBeds, surgeons: d.surgeons, coordinator: d.coordinator, location: { lat: d.lat, lng: d.lng }, adminUser: session.user.id,
  });
  const admins = await User.find({ role: 'admin' }).select('_id');
  await Promise.all(admins.map((a) => notify(a._id, { title: 'New hospital application', body: h.name, type: 'approval', link: '/admin' })));
  await audit(req, { actor: session.user, action: 'hospital.apply', target: h.registrationNumber });
  return ok(h, null, 201);
}, { roles: ['hospital'] });
