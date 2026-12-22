import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import connectDB from '@/lib/db';
import Article from '@/models/Article';
import { escapeRegex } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function Awareness({ searchParams }) {
  const sp = await searchParams;
  const q = (sp.q || '').slice(0, 60), category = sp.category || '';
  let items = [], categories = [], offline = false;
  try {
    await connectDB();
    const f = { published: true };
    if (category) f.category = category;
    if (q) { const re = new RegExp(escapeRegex(q), 'i'); f.$or = [{ title: re }, { summary: re }, { body: re }]; }
    items = JSON.parse(JSON.stringify(await Article.find(f).select('-body').sort('-createdAt').limit(30)));
    categories = await Article.distinct('category', { published: true });
  } catch { offline = true; }
  return (
    <>
      <Navbar />
      <main className="wrap" style={{ padding: '32px 0 80px' }}>
        <span className="mono">Learn · Educational content</span>
        <h2 className="serif" style={{ margin: '10px 0 22px' }}>Know the facts. <em>Share</em> the hope.</h2>
        <form className="row" style={{ marginBottom: 16 }}>
          <input name="q" defaultValue={q} placeholder="Search articles…" style={{ maxWidth: 320, margin: 0 }} aria-label="Search articles" />
          <button className="btn sm">Search</button>
        </form>
        <div className="row" style={{ marginBottom: 20 }}>
          <Link className={`chip ${!category ? 'on' : ''}`} href="/awareness">All</Link>
          {categories.map((c) => <Link key={c} className={`chip ${category === c ? 'on' : ''}`} href={`/awareness?category=${encodeURIComponent(c)}`}>{c}</Link>)}
        </div>
        {offline && <p className="err">Database not connected yet.</p>}
        <div className="grid g4" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(290px,1fr))' }}>
          {items.map((a) => (<Link key={a._id} href={`/awareness/${a.slug}`} className="panel" style={{ textDecoration: 'none' }}><span className="mono">{a.category}</span><h3 className="serif" style={{ fontSize: '1.4rem', margin: '10px 0' }}>{a.title}</h3><p style={{ color: 'var(--mut)', fontSize: '.92rem' }}>{a.summary}</p><p className="mono" style={{ marginTop: 14, color: 'var(--acc)' }}>{a.readMinutes} min read →</p></Link>))}
          {!offline && items.length === 0 && <div className="panel" style={{ color: 'var(--mut)' }}>No articles match your search.</div>}
        </div>
      </main>
      <Footer />
    </>
  );
}
