'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/client';

// Live notifications: Server-Sent Events first, polling as a fallback.
export default function NotificationBell() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const unread = items.filter((n) => !n.read).length;

  useEffect(() => {
    let es, timer, alive = true;
    const load = () => api('/api/notifications').then((r) => alive && setItems(r.data)).catch(() => {});
    load();
    if (typeof EventSource !== 'undefined') {
      es = new EventSource('/api/events');
      es.onmessage = (e) => { try { setItems((cur) => [...JSON.parse(e.data).reverse(), ...cur]); } catch {} };
      es.onerror = () => { es.close(); timer = setInterval(load, 20000); }; // fall back to polling
    } else timer = setInterval(load, 20000);
    return () => { alive = false; es?.close(); clearInterval(timer); };
  }, []);

  const markRead = async () => { await api('/api/notifications', { method: 'PATCH' }); setItems((c) => c.map((n) => ({ ...n, read: true }))); };
  return (
    <div style={{ position: 'relative' }}>
      <button className="icon-btn" aria-label={`Notifications, ${unread} unread`} onClick={() => setOpen(!open)}>
        🔔{unread > 0 && <span className="badge">{unread}</span>}
      </button>
      {open && (
        <div className="drop" role="menu">
          {items.length === 0 && <div>No notifications yet.</div>}
          {items.slice(0, 8).map((n) => (<div key={n._id} className={n.read ? '' : 'u'}>{n.title}<small>{n.body}</small></div>))}
          {unread > 0 && <button className="btn out sm" style={{ margin: 8 }} onClick={markRead}>Mark all read</button>}
        </div>
      )}
    </div>
  );
}
