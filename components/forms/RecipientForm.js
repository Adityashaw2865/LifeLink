'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { api } from '@/lib/client';

const BLOOD = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const ORGANS = ['kidney', 'liver', 'heart', 'lungs', 'pancreas', 'cornea'];

export default function RecipientForm() {
  const router = useRouter();
  const [hospitals, setHospitals] = useState([]);
  const [f, setF] = useState({ dob: '', weightKg: '', bloodGroup: '', organNeeded: 'kidney', urgency: 3, diagnosis: '', hospital: '', city: '', consent: false });
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  useEffect(() => { api('/api/hospitals?limit=50').then((r) => setHospitals(r.data)).catch(() => {}); }, []);

  async function submit(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      await api('/api/recipients', { method: 'POST', body: {
        dob: f.dob, weightKg: f.weightKg ? Number(f.weightKg) : undefined, bloodGroup: f.bloodGroup, organNeeded: f.organNeeded,
        urgency: Number(f.urgency), diagnosis: f.diagnosis, hospital: f.hospital || undefined, city: f.city || undefined, consent: f.consent || undefined,
      } });
      toast.success('Registration received. Your hospital will verify it.'); router.refresh();
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  }
  return (
    <form className="panel" onSubmit={submit} noValidate>
      <h3>Register your medical need</h3>
      <div className="grid g2">
        <label>Date of birth<input type="date" value={f.dob} onChange={set('dob')} /></label>
        <label>Blood group<select value={f.bloodGroup} onChange={set('bloodGroup')}><option value="">Select…</option>{BLOOD.map((b) => <option key={b}>{b}</option>)}</select></label>
        <label>Organ required<select value={f.organNeeded} onChange={set('organNeeded')}>{ORGANS.map((o) => <option key={o}>{o}</option>)}</select></label>
        <label>Urgency (1 low – 5 critical)<select value={f.urgency} onChange={set('urgency')}>{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select></label>
        <label>Weight (kg)<input type="number" value={f.weightKg} onChange={set('weightKg')} /></label>
        <label>City<input value={f.city} onChange={set('city')} /></label>
      </div>
      <label>Diagnosis<input value={f.diagnosis} onChange={set('diagnosis')} placeholder="End-stage renal disease" /></label>
      <label>Treating hospital<select value={f.hospital} onChange={set('hospital')}><option value="">Select…</option>{hospitals.map((h) => <option key={h._id} value={h._id}>{h.name} · {h.city}</option>)}</select></label>
      <label style={{ textTransform: 'none', letterSpacing: 0, fontSize: '.92rem', color: 'var(--ink)' }}><input type="checkbox" checked={f.consent} onChange={(e) => setF({ ...f, consent: e.target.checked })} />The details are accurate. I understand that listing depends on hospital verification and does not guarantee a match.</label>
      <p className="err" role="alert">{err}</p>
      <button className="btn acc" disabled={busy}>{busy ? 'Submitting…' : 'Submit registration'}</button>
    </form>
  );
}
