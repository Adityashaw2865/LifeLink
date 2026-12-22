'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { api } from '@/lib/client';

const ORGANS = ['kidney', 'liver', 'heart', 'lungs', 'pancreas', 'cornea'];

export default function HospitalForm() {
  const router = useRouter();
  const [f, setF] = useState({ name: '', registrationNumber: '', city: '', state: '', organs: [], icuBeds: '', surgeons: '', cn: '', ce: '' });
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const toggle = (o) => setF({ ...f, organs: f.organs.includes(o) ? f.organs.filter((x) => x !== o) : [...f.organs, o] });
  async function submit(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      await api('/api/hospitals', { method: 'POST', body: {
        name: f.name, registrationNumber: f.registrationNumber, city: f.city, state: f.state || undefined, organs: f.organs,
        icuBeds: f.icuBeds ? Number(f.icuBeds) : undefined, surgeons: f.surgeons ? Number(f.surgeons) : undefined, coordinator: { name: f.cn, email: f.ce },
      } });
      toast.success('Application submitted for admin review.'); router.refresh();
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  }
  return (
    <form className="panel" onSubmit={submit} noValidate>
      <h3>Register your hospital</h3>
      <div className="grid g2">
        <label>Hospital name<input value={f.name} onChange={set('name')} /></label>
        <label>Registration / licence number<input value={f.registrationNumber} onChange={set('registrationNumber')} /></label>
        <label>City<input value={f.city} onChange={set('city')} /></label>
        <label>State<input value={f.state} onChange={set('state')} /></label>
        <label>ICU beds<input type="number" value={f.icuBeds} onChange={set('icuBeds')} /></label>
        <label>Transplant surgeons<input type="number" value={f.surgeons} onChange={set('surgeons')} /></label>
        <label>Coordinator name<input value={f.cn} onChange={set('cn')} /></label>
        <label>Coordinator email<input type="email" value={f.ce} onChange={set('ce')} /></label>
      </div>
      <label>Organs your centre can transplant</label>
      <div className="row" style={{ marginBottom: 16 }}>{ORGANS.map((o) => <button type="button" key={o} className={`chip ${f.organs.includes(o) ? 'on' : ''}`} onClick={() => toggle(o)}>{o}</button>)}</div>
      <p className="err" role="alert">{err}</p>
      <button className="btn acc" disabled={busy}>{busy ? 'Submitting…' : 'Submit for approval'}</button>
    </form>
  );
}
