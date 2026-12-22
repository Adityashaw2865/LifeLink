'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signIn, getSession } from 'next-auth/react';
import { toast } from 'sonner';
import Logo from '@/components/Logo';
import { api } from '@/lib/client';

export default function Login() {
  const router = useRouter();
  const [f, setF] = useState({ email: '', password: '', otp: '' });
  const [step, setStep] = useState('credentials'); // credentials → otp (hospital / admin only)
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function finish() {
    const res = await signIn('credentials', { redirect: false, email: f.email, password: f.password, otp: f.otp });
    if (res?.error) throw new Error(step === 'otp' ? 'Incorrect or expired code.' : 'Incorrect email or password.');
    const s = await getSession();
    router.push(`/${s.user.role}`); router.refresh();
  }
  async function submit(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      if (step === 'credentials') {
        const { data } = await api('/api/auth/otp', { method: 'POST', body: { email: f.email, password: f.password } });
        if (data.required) { setStep('otp'); toast.info('We emailed you a 6-digit code.'); if (data.devOtp) toast(`Dev code: ${data.devOtp}`); }
        else await finish();
      } else await finish();
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  }
  return (
    <main className="auth"><form className="panel" onSubmit={submit} noValidate>
      <Link className="brand" href="/"><Logo />LifeLink</Link>
      <h2 className="serif" style={{ fontSize: '2.2rem', margin: '18px 0 6px' }}>Welcome <em>back</em></h2>
      <p style={{ color: 'var(--mut)', marginBottom: 20 }}>{step === 'otp' ? 'Enter the 6-digit code we emailed you.' : 'Sign in to continue.'}</p>
      {step === 'credentials' ? (<>
        <label>Email<input type="email" value={f.email} onChange={set('email')} autoComplete="email" required /></label>
        <label>Password<input type="password" value={f.password} onChange={set('password')} autoComplete="current-password" required /></label>
      </>) : (<label>One-time code<input inputMode="numeric" maxLength={6} value={f.otp} onChange={set('otp')} autoFocus /></label>)}
      <p className="err" role="alert">{err}</p>
      <button className="btn acc" style={{ width: '100%', justifyContent: 'center' }} disabled={busy}>{busy ? 'Please wait…' : step === 'otp' ? 'Verify and continue →' : 'Sign in →'}</button>
      <p style={{ marginTop: 18, color: 'var(--mut)' }}>New here? <Link href="/register" style={{ color: 'var(--acc)' }}>Create an account</Link></p>
    </form></main>
  );
}
