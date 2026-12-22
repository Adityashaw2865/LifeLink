import Message from '@/models/Message';
import User from '@/models/User';
import Hospital from '@/models/Hospital';
import DonorProfile from '@/models/DonorProfile';
import RecipientProfile from '@/models/RecipientProfile';
import Appointment from '@/models/Appointment';
import { handler, ok, fail, body, notify } from '@/lib/utils';
import { messageSchema } from '@/lib/schemas';

// GET /api/messages?with=<userId> → the conversation between you and that user.
export const GET = handler(async (req, { session }) => {
  const other = new URL(req.url).searchParams.get('with');
  if (!other) return fail('Pass ?with=<userId>.', 400);
  const thread = Message.threadKey(session.user.id, other);
  await Message.updateMany({ thread, to: session.user.id, readAt: null }, { readAt: new Date() });
  return ok(await Message.find({ thread }).sort('createdAt').limit(200));
}, { roles: ['donor', 'recipient', 'hospital', 'admin'] });

// Allowed: admins, replies, and a hospital with its own donors/recipients.
async function canMessage(user, to) {
  const other = await User.findById(to).select('role status');
  if (!other || other.status === 'blocked') return false;
  if (user.role === 'admin' || other.role === 'admin') return true;
  if (await Message.exists({ thread: Message.threadKey(user.id, to) })) return true;
  const [hospitalUser, personId] = user.role === 'hospital' ? [user.id, to] : [to, user.id];
  const h = await Hospital.findOne({ adminUser: hospitalUser, status: 'approved' });
  if (!h) return false;
  if (await RecipientProfile.exists({ user: personId, hospital: h._id })) return true;
  const donor = await DonorProfile.findOne({ user: personId });
  return !!donor && !!(await Appointment.exists({ donor: donor._id, hospital: h._id }));
}

export const POST = handler(async (req, { session }) => {
  const d = await body(req, messageSchema);
  if (!(await canMessage(session.user, d.to))) return fail('You cannot message this user.', 403);
  const m = await Message.create({ thread: Message.threadKey(session.user.id, d.to), from: session.user.id, to: d.to, body: d.body });
  await notify(d.to, { title: `New message from ${session.user.name}`, body: d.body.slice(0, 80), type: 'message' });
  return ok(m, null, 201);
}, { roles: ['donor', 'recipient', 'hospital', 'admin'], limit: 60 });
