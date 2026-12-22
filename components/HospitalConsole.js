'use client';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/client';

const LABELS = { urgency: 'Urgency', wait: 'Waiting time', distance: 'Distance', fit: 'Age & size fit', hla: 'HLA match' };
const WEIGHTS = { urgency: 0.3, wait: 0.25, distance: 0.2, fit: 0.15, hla: 0.1 };
const NEXT = { suggested: ['hospital_review', 'Send for review'], hospital_review: ['approved', 'Approve'], approved: ['confirmed', 'Confirm match'] };
const TONE = { confirmed: 'ok', approved: 'ok', rejected: 'bad', hospital_review: 'warn', suggested: '' };

export default function HospitalConsole() {
  const [tab, setTab] = useState('matching');
  const [organs, setOrgans] = useState([]); const [organId, setOrganId] = useState('');
  const [ranked, setRanked] = useState([]); const [meta, setMeta] = useState(null);
  const [matches, setMatches] = useState([]); const [queue, setQueue] = useState([]);
  const [donors, setDonors] = useState([]); const [transplants, setTransplants] = useState([]);
  const [inv, setInv] = useState({ type: 'kidney', donorId: '', hours: 12 });
  const [sched, setSched] = useState({ matchId: '', surgeon: 'Dr. Rao', theatre: 'OT-1', when: '' });

  const run = (fn) => fn().catch((e) => toast.error(e.message));
  const loadAll = useCallback(() => run(async () => {
    const [o, m, q, t] = await Promise.all([api('/api/organs'), api('/api/matches'), api('/api/recipients?status=registered&limit=50'), api('/api/transplants')]);
    setOrgans(o.data); setMatches(m.data); setQueue(q.data); setTransplants(t.data);
  }), []);
  useEffect(() => { loadAll(); run(async () => setDonors((await api('/api/donors?limit=50')).data)); }, [loadAll]);

  const rank = (id) => run(async () => { setOrganId(id); if (!id) return setRanked([]); const r = await api(`/api/matches?organId=${id}`); setRanked(r.data); setMeta(r.meta); });
  const suggest = (recipientId) => run(async () => { await api('/api/matches', { method: 'POST', body: { organId, recipientId } }); toast.success('Match suggested'); loadAll(); });
  const move = (id, status) => run(async () => { await api(`/api/matches/${id}`, { method: 'PATCH', body: { status } }); toast.success(`Match ${status.replace('_', ' ')}`); loadAll(); });
  const verify = (id) => run(async () => { await api(`/api/recipients/${id}`, { method: 'PATCH', body: { action: 'verify' } }); toast.success('Recipient added to waiting list'); loadAll(); });
  const logOrgan = () => run(async () => { await api('/api/organs', { method: 'POST', body: { type: inv.type, donorId: inv.donorId, viabilityHours: Number(inv.hours) } }); toast.success('Organ logged'); loadAll(); });
  const schedule = () => run(async () => { await api('/api/transplants', { method: 'POST', body: { matchId: sched.matchId, surgeon: sched.surgeon, theatre: sched.theatre, scheduledAt: sched.when } }); toast.success('Surgery scheduled'); loadAll(); });
  const finish = (id, action) => run(async () => { await api(`/api/transplants/${id}`, { method: 'PATCH', body: { action } }); toast.success(`Surgery ${action === 'complete' ? 'completed' : 'cancelled'}`); loadAll(); });

  return (
    <div className="grid">
      <div className="tabs">{[['matching', 'Matching engine'], ['recipients', `Verification (${queue.length})`], ['inventory', 'Inventory'], ['surgery', 'Surgery']].map(([k, l]) => (<button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>))}</div>

      {tab === 'matching' && (<>
        <div className="panel"><h3>Ranked compatible matches</h3>
          <label>Available organ<select value={organId} onChange={(e) => rank(e.target.value)}><option value="">Select an organ…</option>{organs.filter((o) => o.status === 'available').map((o) => (<option key={o._id} value={o._id}>{o.type} · {o.donor?.bloodGroup} · {o.donor?.donorId} · {o.hoursLeft}h left</option>))}</select></label>
          {meta && <p className="mono">{meta.excluded} recipient(s) excluded by blood group / organ (hard filter)</p>}
        </div>
        {ranked.map((x, i) => (
          <div className="panel" key={x.recipientId}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <div><span className="mono">#{i + 1} · {x.code}</span><h3 style={{ margin: 0 }}>{x.name}, {x.bloodGroup}</h3><p style={{ color: 'var(--mut)', fontSize: '.9rem' }}>urgency {x.urgency}/5 · {x.waitDays} days waiting{x.distanceKm != null ? ` · ${x.distanceKm} km` : ''}</p></div>
              <div className="row"><b className="serif" style={{ fontSize: '2.4rem', color: 'var(--acc)' }}>{Math.round(x.score)}</b><button className="btn sm" onClick={() => suggest(x.recipientId)}>Suggest</button></div>
            </div>
            {Object.keys(WEIGHTS).map((k) => (<div key={k} style={{ display: 'grid', gridTemplateColumns: '150px 1fr 40px', gap: 12, alignItems: 'center', padding: '5px 0', fontSize: '.88rem' }}><span>{LABELS[k]} <span className="mono">×{WEIGHTS[k]}</span></span><div className="bar"><i style={{ width: `${x.breakdown[k]}%` }} /></div><span className="mono" style={{ textAlign: 'right' }}>{Math.round(x.breakdown[k])}</span></div>))}
          </div>))}
        <div className="panel ov"><h3>Match requests</h3>
          <table className="t2"><thead><tr><th>Recipient</th><th>Organ</th><th>Score</th><th>Status</th><th /></tr></thead><tbody>
            {matches.map((m) => (<tr key={m._id}><td>{m.recipient?.user?.name} <span className="mono">{m.recipient?.recipientId}</span></td><td>{m.organ?.type}</td><td>{Math.round(m.score)}</td><td><span className={`tag ${TONE[m.status]}`}>{m.status.replace('_', ' ')}</span></td>
              <td className="row">{NEXT[m.status] && <button className="btn sm" onClick={() => move(m._id, NEXT[m.status][0])}>{NEXT[m.status][1]}</button>}{NEXT[m.status] && <button className="btn out sm" onClick={() => move(m._id, 'rejected')}>Reject</button>}</td></tr>))}
            {matches.length === 0 && <tr><td colSpan={5} style={{ color: 'var(--mut)' }}>No match requests yet.</td></tr>}
          </tbody></table></div>
      </>)}

      {tab === 'recipients' && (<div className="panel ov"><h3>Recipients awaiting verification</h3>
        <table className="t2"><thead><tr><th>Patient</th><th>Organ</th><th>Blood</th><th>Urgency</th><th /></tr></thead><tbody>
          {queue.map((r) => (<tr key={r._id}><td>{r.user?.name}</td><td>{r.organNeeded}</td><td>{r.bloodGroup}</td><td>{r.urgency}/5</td><td><button className="btn sm" onClick={() => verify(r._id)}>Verify</button></td></tr>))}
          {queue.length === 0 && <tr><td colSpan={5} style={{ color: 'var(--mut)' }}>Nothing to verify. All caught up.</td></tr>}
        </tbody></table></div>)}

      {tab === 'inventory' && (<div className="grid g2">
        <div className="panel ov"><h3>Organ availability log</h3><table className="t2"><thead><tr><th>Organ</th><th>Donor</th><th>Time left</th><th>Status</th></tr></thead><tbody>
          {organs.map((o) => (<tr key={o._id}><td>{o.type}</td><td className="mono">{o.donor?.donorId}</td><td>{o.status === 'available' ? `${o.hoursLeft}h` : '—'}</td><td><span className={`tag ${o.status === 'available' ? 'ok' : ''}`}>{o.status}</span></td></tr>))}</tbody></table></div>
        <div className="panel"><h3>Log an organ</h3>
          <label>Organ<select value={inv.type} onChange={(e) => setInv({ ...inv, type: e.target.value })}>{['kidney', 'liver', 'heart', 'lungs', 'pancreas', 'cornea'].map((o) => <option key={o}>{o}</option>)}</select></label>
          <label>Donor<select value={inv.donorId} onChange={(e) => setInv({ ...inv, donorId: e.target.value })}><option value="">Select…</option>{donors.map((d) => <option key={d._id} value={d._id}>{d.donorId} · {d.bloodGroup}</option>)}</select></label>
          <label>Viability (hours)<input type="number" min={1} value={inv.hours} onChange={(e) => setInv({ ...inv, hours: e.target.value })} /></label>
          <button className="btn acc" onClick={logOrgan} disabled={!inv.donorId}>Add to inventory</button></div></div>)}

      {tab === 'surgery' && (<div className="grid g2">
        <div className="panel ov"><h3>Surgeries</h3><table className="t2"><thead><tr><th>When</th><th>Recipient</th><th>Surgeon</th><th>Theatre</th><th>Status</th><th /></tr></thead><tbody>
          {transplants.map((t) => (<tr key={t._id}><td>{new Date(t.scheduledAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</td><td>{t.recipient?.user?.name}</td><td>{t.surgeon}</td><td>{t.theatre}</td><td><span className={`tag ${t.status === 'completed' ? 'ok' : ''}`}>{t.status}</span></td>
            <td className="row">{t.status === 'scheduled' && <><button className="btn sm" onClick={() => finish(t._id, 'complete')}>Complete</button><button className="btn out sm" onClick={() => finish(t._id, 'cancel')}>Cancel</button></>}</td></tr>))}</tbody></table></div>
        <div className="panel"><h3>Schedule surgery</h3>
          <label>Confirmed match<select value={sched.matchId} onChange={(e) => setSched({ ...sched, matchId: e.target.value })}><option value="">Select…</option>{matches.filter((m) => m.status === 'confirmed').map((m) => <option key={m._id} value={m._id}>{m.recipient?.user?.name} · {m.organ?.type}</option>)}</select></label>
          <label>Surgeon<input value={sched.surgeon} onChange={(e) => setSched({ ...sched, surgeon: e.target.value })} /></label>
          <label>Theatre<input value={sched.theatre} onChange={(e) => setSched({ ...sched, theatre: e.target.value })} /></label>
          <label>Date and time<input type="datetime-local" value={sched.when} onChange={(e) => setSched({ ...sched, when: e.target.value })} /></label>
          <button className="btn acc" onClick={schedule} disabled={!sched.matchId || !sched.when}>Schedule</button>
          <p className="mono" style={{ marginTop: 10 }}>A theatre cannot be booked twice at the same time.</p></div></div>)}
    </div>
  );
}
