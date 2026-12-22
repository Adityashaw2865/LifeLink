'use client';
export default function Error({ error, reset }) {
  return (
    <main className="auth"><div className="panel" style={{ textAlign: 'center' }}>
      <h3>Something went wrong</h3>
      <p style={{ color: 'var(--mut)', margin: '8px 0 16px' }}>{error?.message || 'Please try again.'}</p>
      <button className="btn" onClick={reset}>Try again</button>
    </div></main>
  );
}
