'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { api } from '@/lib/client';

const BLOOD = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const ORGANS = ['kidney', 'liver', 'heart', 'lungs', 'pancreas', 'cornea'];

// Create or update the donor pledge. `initial` is the existing profile when editing.
export default function PledgeForm({ initial }) {
  const router = useRouter();
  const [f, setF] = useState({
    dob: initial?.dob?.slice(0, 10) || '', gender: initial?.gender || 'male', bloodGroup: initial?.bloodGroup || '', weightKg: initial?.weightKg || '',
    organs: initial?.organs || [], donationType: initial?.donationType || 'deceased', city: initial?.location?.city || '',
    kn: initial?.nextOfKin?.name || '', krel: initial?.nextOfKin?.relation || 'Spouse', kph: initial?.nextOfKin?.phone || '', kem: initial?.nextOfKin?.email || '',
    consent: false, signature: '',
  });
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const toggle = (o) => setF({ ...f, organs: f.organs.includes(o) ? f.organs.filter((x) => x !== o) : [...f.organs, o] });

  async function submit(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      await api('/api/donors', { method: 'POST', body: {
        dob: f.dob, gender: f.gender, bloodGroup: f.bloodGroup, weightKg: f.weightKg ? Number(f.weightKg) : undefined, organs: f.organs,
        donationType: f.donationType, city: f.city || undefined, consent: f.consent || undefined, signature: f.signature,
        nextOfKin: { name: f.kn, relation: f.krel, phone: f.kph, email: f.kem || undefined },
      } });
      toast.success(initial ? 'Pledge updated' : 'Pledge submitted. Thank you!'); router.refresh();
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  }
  return (
    <form className="panel" onSubmit={submit} noValidate>
      <h3>{initial ? 'Edit your pledge' : 'Register as a donor'}</h3>
      <div className="grid g2">
        <label>Date of birth<input type="date" value={f.dob} onChange={set('dob')} /></label>
        <label>Blood group<select value={f.bloodGroup} onChange={set('bloodGroup')}><option value="">Select…</option>{BLOOD.map((b) => <option key={b}>{b}</option>)}</select></label>
        <label>Weight (kg)<input type="number" value={f.weightKg} onChange={set('weightKg')} /></label>
        <label>City<input value={f.city} onChange={set('city')} /></label>
      </div>
      <label>Organs and tissues</label>
      <div className="row" style={{ marginBottom: 16 }}>{ORGANS.map((o) => <button type="button" key={o} className={`chip ${f.organs.includes(o) ? 'on' : ''}`} onClick={() => toggle(o)}>{o}</button>)}</div>
      <h3 style={{ marginTop: 8 }}>Next of kin</h3>
      <div className="grid g2">
        <label>Name<input value={f.kn} onChange={set('kn')} /></label>
        <label>Mobile<input inputMode="numeric" maxLength={10} value={f.kph} onChange={set('kph')} /></label>
        <label>Relationship<select value={f.krel} onChange={set('krel')}>{['Spouse', 'Parent', 'Child', 'Sibling', 'Friend'].map((r) => <option key={r}>{r}</option>)}</select></label>
        <label>Email (they will be notified)<input type="email" value={f.kem} onChange={set('kem')} /></label>
      </div>
      <label style={{ textTransform: 'none', letterSpacing: 0, fontSize: '.92rem', color: 'var(--ink)' }}><input type="checkbox" checked={f.consent} onChange={(e) => setF({ ...f, consent: e.target.checked })} />I voluntarily pledge the selected organs, as permitted under THOTA 1994.</label>
      <label>Type your full name as signature<input value={f.signature} onChange={set('signature')} /></label>
      <p className="err" role="alert">{err}</p>
      <button className="btn acc" disabled={busy}>{busy ? 'Saving…' : initial ? 'Save changes' : 'Submit pledge'}</button>
    </form>
  );
}
