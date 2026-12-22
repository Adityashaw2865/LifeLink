'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { api } from '@/lib/client';

const HospitalMap = dynamic(() => import('@/components/HospitalMap'), { ssr: false, loading: () => <div className="map" /> });
const ORGANS = ['', 'kidney', 'liver', 'heart', 'lungs', 'pancreas', 'cornea'];

export default function Hospitals() {
  const [list, setList] = useState([]); const [q, setQ] = useState(''); const [organ, setOrgan] = useState(''); const [err, setErr] = useState('');
  useEffect(() => {
    const t = setTimeout(() => api(`/api/hospitals?limit=50&q=${encodeURIComponent(q)}&organ=${organ}`).then((r) => setList(r.data)).catch((e) => setErr(e.message)), 250);
    return () => clearTimeout(t);
  }, [q, organ]);
  return (
    <main className="wrap" style={{ padding: '32px 0 80px' }}>
      <Link href="/" className="mono">← Home</Link>
      <h2 className="serif" style={{ margin: '12px 0 20px' }}>Find a hospital <em>near you</em></h2>
      <div className="row" style={{ marginBottom: 16 }}>
        <input placeholder="Search hospital or city…" value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 300, margin: 0 }} aria-label="Search hospitals" />
        <div className="row">{ORGANS.map((o) => <button key={o} className={`chip ${organ === o ? 'on' : ''}`} onClick={() => setOrgan(o)}>{o || 'any organ'}</button>)}</div>
      </div>
      {err && <p className="err">{err}</p>}
      <div className="grid g2" style={{ alignItems: 'start' }}>
        <HospitalMap hospitals={list} />
        <div className="grid">{list.map((h) => (<div className="panel" key={h._id}><div className="row" style={{ justifyContent: 'space-between' }}><b>{h.name}</b><span className="tag ok">verified</span></div><p style={{ color: 'var(--mut)' }}>{h.city}{h.state ? `, ${h.state}` : ''}</p><div className="row" style={{ marginTop: 8 }}>{h.organs.map((o) => <span className="tag" key={o}>{o}</span>)}</div></div>))}
          {list.length === 0 && <div className="panel" style={{ color: 'var(--mut)' }}>No hospitals match these filters.</div>}</div>
      </div>
    </main>
  );
}
