'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { api } from '@/lib/client';

// Screening appointments + withdraw pledge.
export default function DonorActions() {
  const router = useRouter();
  const [hospitals, setHospitals] = useState([]); const [appts, setAppts] = useState([]);
  const [h, setH] = useState(''); const [when, setWhen] = useState('');
  const load = () => api('/api/appointments').then((r) => setAppts(r.data)).catch(() => {});
  useEffect(() => { api('/api/hospitals?limit=50').then((r) => setHospitals(r.data)); load(); }, []);

  async function book() {
    try { await api('/api/appointments', { method: 'POST', body: { hospitalId: h, scheduledAt: when } }); toast.success('Screening booked'); load(); }
    catch (x) { toast.error(x.message); }
  }
  async function withdraw() {
    if (!confirm('Withdraw your pledge? Your next of kin will not be notified automatically.')) return;
    try { await api('/api/donors/me', { method: 'DELETE' }); toast('Pledge withdrawn'); router.refresh(); } catch (x) { toast.error(x.message); }
  }
  return (
    <div className="grid g2">
      <div className="panel">
        <h3>Book a medical screening</h3>
        <label>Hospital<select value={h} onChange={(e) => setH(e.target.value)}><option value="">Select…</option>{hospitals.map((x) => <option key={x._id} value={x._id}>{x.name} · {x.city}</option>)}</select></label>
        <label>Date and time<input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} /></label>
        <button className="btn" onClick={book} disabled={!h || !when}>Book screening</button>
        <div style={{ marginTop: 18 }}>{appts.map((a) => (<div key={a._id} className="row" style={{ justifyContent: 'space-between', padding: '8px 0', borderTop: '1px solid var(--line)' }}><span>{new Date(a.scheduledAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })} · {a.hospital?.name}</span><span className="tag">{a.status}</span></div>))}</div>
      </div>
      <div className="panel"><h3>Manage pledge</h3><p style={{ color: 'var(--mut)', marginBottom: 16 }}>You can withdraw at any time. The record is kept for the audit trail.</p><button className="btn out" onClick={withdraw}>Withdraw pledge</button></div>
    </div>
  );
}
