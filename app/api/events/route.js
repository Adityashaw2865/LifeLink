import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import connectDB from '@/lib/db';
import User from '@/models/User';
import Notification from '@/models/Notification';

export const dynamic = 'force-dynamic';

// Server-Sent Events: pushes new notifications to the open browser tab every few seconds.
// The client falls back to polling /api/notifications if EventSource is unavailable.
export async function GET(req) {
  const session = await getServerSession(authOptions);
  if (!session) return new Response('Unauthorized', { status: 401 });
  await connectDB();
  if (!(await User.exists({ _id: session.user.id, status: { $ne: 'blocked' } }))) return new Response('Unauthorized', { status: 401 });
  const enc = new TextEncoder();
  let last = new Date();
  const stream = new ReadableStream({
    start(controller) {
      const tick = async () => {
        const items = await Notification.find({ user: session.user.id, createdAt: { $gt: last } }).sort('createdAt').lean();
        if (items.length) { last = items[items.length - 1].createdAt; controller.enqueue(enc.encode(`data: ${JSON.stringify(items)}\n\n`)); }
        else controller.enqueue(enc.encode(': ping\n\n'));
      };
      const timer = setInterval(() => tick().catch(() => {}), 5000);
      req.signal.addEventListener('abort', () => { clearInterval(timer); try { controller.close(); } catch {} });
    },
  });
  return new Response(stream, { headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive' } });
}
