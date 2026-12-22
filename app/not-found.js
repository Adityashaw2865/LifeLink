import Link from 'next/link';
export default function NotFound() {
  return (
    <main className="auth"><div style={{ textAlign: 'center' }}>
      <span className="mono">Error 404</span>
      <h1 className="serif" style={{ margin: '10px 0' }}>This page <em>flatlined</em>.</h1>
      <p className="lead" style={{ margin: '0 auto 24px' }}>We could not find what you were looking for.</p>
      <Link className="btn acc" href="/">Back to home</Link>
    </div></main>
  );
}
