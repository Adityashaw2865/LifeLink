import Notification from '@/models/Notification';
import { handler, ok } from '@/lib/utils';

export const GET = handler(async (req, { session }) => {
  const [items, unread] = await Promise.all([
    Notification.find({ user: session.user.id }).sort('-createdAt').limit(30),
    Notification.countDocuments({ user: session.user.id, read: false }),
  ]);
  return ok(items, { unread });
}, { roles: ['donor', 'recipient', 'hospital', 'admin'] });

// Mark everything as read.
export const PATCH = handler(async (req, { session }) => {
  await Notification.updateMany({ user: session.user.id, read: false }, { read: true });
  return ok({ unread: 0 });
}, { roles: ['donor', 'recipient', 'hospital', 'admin'] });
