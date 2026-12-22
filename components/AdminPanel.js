'use client';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '@/lib/client';

export default function AdminPanel() {
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null); const [pending, setPending] = useState([]);
  const [users, setUsers] = useState([]); const [q, setQ] = useState(''); const [audit, setAudit] = useState([]);
  const run = (fn) => fn().catch((e) => toast.error(e.message));
  const load = useCallback(() => run(async () => {
    const [s, h, a] = await Promise.all([api('/api/admin/stats'), api('/api/hospitals?all=1&limit=50'), api('/api/admin/audit?limit=25')]);
    setStats(s.data); setPending(h.data.filter((x) => x.status === 'pending')); setAudit(a.data);
  }), []);
  const loadUsers = useCallback(() => run(async () => setUsers((await api(`/api/admin/users?limit=20&q=${encodeURIComponent(q)}`)).data)), [q]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (tab === 'users') loadUsers(); }, [tab, loadUsers]);

  const decide = (id, action) => run(async () => { await api(`/api/hospitals/${id}`, { method: 'PATCH', body: { action } }); toast.success(`Hospital ${action}d`); load(); });
  const userAct = (id, action) => run(async () => { await api(`/api/admin/users/${id}`, { method: 'PATCH', body: { action } }); toast.success(`User ${action}ed`); loadUsers(); });
  const del = (id) => run(async () => { if (!confirm('Delete this user permanently?')) return; await api(`/api/admin/users/${id}`, { method: 'DELETE' }); toast('User deleted'); loadUsers(); });

  const T = stats?.totals;
  return (
    <div className="grid">
      <div className="tabs">{[['overview', 'Overview'], ['approvals', `Approvals (${pending.length})`], ['users', 'Users'], ['audit', 'Audit log']].map(([k, l]) => (<button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>))}</div>

      {tab === 'overview' && T && (<>
        <div className="grid g4">{[['Users', T.users], ['Donors', T.donors], ['On waiting list', T.recipients], ['Verified hospitals', T.hospitals], ['Pending approvals', T.pendingHospitals], ['Transplants', T.transplants]].map(([l, n]) => (<div className="panel kpi" key={l}><span className="mono">{l}</span><b>{n}</b></div>))}</div>
        <div className="grid g2">
          <div className="panel"><h3>Registrations · last 12 months</h3><div style={{ height: 220 }}><ResponsiveContainer><BarChart data={stats.registrations.map((r) => ({ m: r._id.slice(2), n: r.count }))}><XAxis dataKey="m" tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} width={30} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="n" fill="var(--acc)" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div></div>
          <div className="panel"><h3>Pledges by organ</h3><div style={{ height: 220 }}><ResponsiveContainer><BarChart data={stats.organs.map((o) => ({ o: o._id, n: o.count }))}><XAxis dataKey="o" tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} width={30} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="n" fill="var(--ink)" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div></div>
        </div>
        <div className="panel"><h3>Fraud and misuse flags</h3>
          {stats.flags.length === 0 ? <p style={{ color: 'var(--mut)' }}>No suspicious patterns detected.</p> : stats.flags.map((f) => (<div key={f.phone} className="row" style={{ justifyContent: 'space-between', padding: '8px 0', borderTop: '1px solid var(--line)' }}><span>{f.accounts} accounts share the phone number <b>{f.phone}</b></span><span className="tag bad">duplicate phone</span></div>))}</div>
      </>)}

      {tab === 'approvals' && (<div className="panel ov"><h3>Hospital approval queue</h3><table className="t2"><thead><tr><th>Hospital</th><th>City</th><th>Licence</th><th /></tr></thead><tbody>
        {pending.map((h) => (<tr key={h._id}><td><b>{h.name}</b></td><td>{h.city}</td><td className="mono">{h.registrationNumber}</td><td className="row"><button className="btn sm" onClick={() => decide(h._id, 'approve')}>Approve</button><button className="btn out sm" onClick={() => decide(h._id, 'reject')}>Reject</button></td></tr>))}
        {pending.length === 0 && <tr><td colSpan={4} style={{ color: 'var(--mut)' }}>All caught up. No pending approvals.</td></tr>}</tbody></table></div>)}

      {tab === 'users' && (<div className="panel ov"><div className="row" style={{ justifyContent: 'space-between' }}><h3>Users</h3><input placeholder="Search name, email, city…" style={{ maxWidth: 280, margin: 0 }} value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <table className="t2"><thead><tr><th>User</th><th>Role</th><th>City</th><th>Status</th><th /></tr></thead><tbody>
          {users.map((u) => (<tr key={u._id}><td><b>{u.name}</b><div className="mono">{u.email}</div></td><td>{u.role}</td><td>{u.city}</td><td><span className={`tag ${u.status === 'active' ? 'ok' : u.status === 'blocked' ? 'bad' : 'warn'}`}>{u.status}</span></td>
            <td className="row">{u.role !== 'admin' && <><button className="btn out sm" onClick={() => userAct(u._id, u.status === 'blocked' ? 'unblock' : 'block')}>{u.status === 'blocked' ? 'Unblock' : 'Block'}</button><button className="btn out sm" onClick={() => del(u._id)}>Delete</button></>}</td></tr>))}</tbody></table></div>)}

      {tab === 'audit' && (<div className="panel ov"><h3>Audit log</h3><table className="t2"><thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Target</th><th>IP</th></tr></thead><tbody>
        {audit.map((a) => (<tr key={a._id}><td className="mono">{new Date(a.createdAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}</td><td>{a.actorName}</td><td>{a.action}</td><td>{a.target}</td><td className="mono">{a.ip}</td></tr>))}</tbody></table></div>)}
    </div>
  );
}
