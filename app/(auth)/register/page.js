'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { toast } from 'sonner';
import Logo from '@/components/Logo';
import { api } from '@/lib/client';

const strength = (v) => [v.length >= 8, /[A-Z]/.test(v) && /[a-z]/.test(v), /\d/.test(v), /[^A-Za-z0-9]/.test(v)].filter(Boolean).length;

export default function Register() {
  const router = useRouter();
  const [f, setF] = useState({ name: '', email: '', password: '', role: 'donor', phone: '', city: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const s = strength(f.password);

  async function submit(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      const body = { ...f, phone: f.phone || undefined, city: f.city || undefined };
      await api('/api/auth/register', { method: 'POST', body });
      if (f.role === 'hospital') { toast.success('Account created. Sign in with the emailed code, then submit your hospital for approval.'); return router.push('/login'); }
      const res = await signIn('credentials', { redirect: false, email: f.email, password: f.password });
      if (res?.error) throw new Error('Account created, but sign-in failed. Please sign in manually.');
      router.push(`/${f.role}`); router.refresh();
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  }
  return (
    <main className="auth"><form className="panel" onSubmit={submit} noValidate>
      <Link className="brand" href="/"><Logo />LifeLink</Link>
      <h2 className="serif" style={{ fontSize: '2.2rem', margin: '18px 0 6px' }}>Create your <em>account</em></h2>
      <div className="row" style={{ margin: '16px 0' }}>{['donor', 'recipient', 'hospital'].map((r) => (<button type="button" key={r} className={`chip ${f.role === r ? 'on' : ''}`} onClick={() => setF({ ...f, role: r })}>{r}</button>))}</div>
      <label>Full name<input value={f.name} onChange={set('name')} autoComplete="name" /></label>
      <label>Email<input type="email" value={f.email} onChange={set('email')} autoComplete="email" /></label>
      <label>Password<input type="password" value={f.password} onChange={set('password')} autoComplete="new-password" /></label>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 5, margin: '-6px 0 14px' }}>
        {[0, 1, 2, 3].map((i) => (<i key={i} style={{ height: 4, borderRadius: 4, background: i < s ? (s < 3 ? '#d99a1d' : '#1f9a6e') : 'var(--line)' }} />))}
      </div>
      <label>Mobile (optional)<input inputMode="numeric" maxLength={10} value={f.phone} onChange={set('phone')} /></label>
      <label>City (optional)<input value={f.city} onChange={set('city')} /></label>
      <p className="err" role="alert">{err}</p>
      <button className="btn acc" style={{ width: '100%', justifyContent: 'center' }} disabled={busy}>{busy ? 'Please wait…' : 'Create account →'}</button>
      <p style={{ marginTop: 18, color: 'var(--mut)' }}>Already registered? <Link href="/login" style={{ color: 'var(--acc)' }}>Sign in</Link></p>
    </form></main>
  );
}
