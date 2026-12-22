import Link from 'next/link';
import { notFound } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import connectDB from '@/lib/db';
import Article from '@/models/Article';

export const dynamic = 'force-dynamic';

export default async function ArticlePage({ params }) {
  await connectDB();
  const a = await Article.findOne({ slug: (await params).slug, published: true }).lean();
  if (!a) notFound();
  return (
    <>
      <Navbar />
      <article className="wrap" style={{ maxWidth: 740, padding: '32px 0 80px' }}>
        <Link href="/awareness" className="mono">← All articles</Link>
        <p className="mono" style={{ marginTop: 20 }}>{a.category} · {a.readMinutes} min read</p>
        <h1 className="serif" style={{ fontSize: 'clamp(2.2rem,5vw,3.4rem)', margin: '12px 0' }}>{a.title}</h1>
        <p className="lead" style={{ marginBottom: 24 }}>{a.summary}</p>
        {a.body.map((p, i) => <p key={i} style={{ margin: '0 0 18px', fontSize: '1.06rem', lineHeight: 1.75 }}>{p}</p>)}
        <p className="mono" style={{ marginTop: 28 }}>Educational content. Not medical or legal advice.</p>
      </article>
      <Footer />
    </>
  );
}
