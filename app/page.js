import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import connectDB from '@/lib/db';
import DonorProfile from '@/models/DonorProfile';
import RecipientProfile from '@/models/RecipientProfile';
import Hospital from '@/models/Hospital';
import Transplant from '@/models/Transplant';
import FAQ from '@/models/FAQ';
import Story from '@/models/Story';

export const dynamic = 'force-dynamic'; // live counters, so never prerender at build time

const FALLBACK_FAQ = [
  { question: 'Who can become a donor?', answer: 'Most adults can pledge. A short eligibility check covers medical and legal criteria.' },
  { question: 'Can I withdraw my pledge?', answer: 'Yes, at any time from your dashboard.' },
];

async function load() {
  try {
    await connectDB();
    const [donors, hospitals, waiting, transplants, faqs, stories] = await Promise.all([
      DonorProfile.countDocuments({ status: { $ne: 'withdrawn' } }), Hospital.countDocuments({ status: 'approved' }),
      RecipientProfile.countDocuments({ status: 'waitlisted' }), Transplant.countDocuments({ status: 'completed' }),
      FAQ.find({ published: true }).sort('order').lean(), Story.find({ published: true }).limit(3).lean(),
    ]);
    return { stats: { donors, hospitals, waiting, transplants }, faqs, stories, live: true };
  } catch { // the page still renders if the database is not connected yet
    return { stats: { donors: 0, hospitals: 0, waiting: 0, transplants: 0 }, faqs: FALLBACK_FAQ, stories: [], live: false };
  }
}

export default async function Home() {
  const { stats, faqs, stories, live } = await load();
  const S = [['Registered donors', stats.donors], ['Verified hospitals', stats.hospitals], ['On waiting list', stats.waiting], ['Transplants completed', stats.transplants]];
  return (
    <>
      <Navbar />
      <header className="wrap hero">
        <span className="mono">India’s transplant coordination network</span>
        <h1 className="serif">Someone is waiting.<br /><em>You</em> can answer.</h1>
        <p className="lead">LifeLink connects donors, patients and verified transplant centres through fair, auditable matching, so every organ reaches the person who needs it most.</p>
        <div className="row"><Link className="btn acc" href="/register">Become a donor →</Link><Link className="btn out" href="/awareness">Learn more</Link></div>
      </header>
      <div className="wrap">
        <div className="stats">{S.map(([l, n]) => (<div key={l}><b>{n.toLocaleString('en-IN')}</b><span className="mono">{l}</span></div>))}</div>
        {!live && <p className="mono" style={{ marginTop: 10 }}>Database not connected yet. Counters show zero until you set MONGODB_URI and run the seed.</p>}
      </div>
      <section className="s" id="how"><div className="wrap">
        <h2 className="serif" style={{ marginBottom: 40 }}>From pledge to <em>transplant</em>, in four steps.</h2>
        <div className="grid g4">
          {[['01', 'Register', 'Create a profile, pledge organs and name your next of kin.'], ['02', 'Verification', 'Hospitals and administrators review documents first.'],
            ['03', 'Matching', 'Blood group is a hard filter. Urgency, wait time and distance are scored openly.'], ['04', 'Transplant', 'Surgery is scheduled and tracked through recovery.']]
            .map(([n, t, d]) => (<div key={n} style={{ borderTop: '1px solid var(--ink)', paddingTop: 16 }}><span className="mono" style={{ color: 'var(--acc)' }}>{n}</span><h3 className="serif" style={{ fontSize: '1.5rem', margin: '12px 0 6px' }}>{t}</h3><p style={{ color: 'var(--mut)' }}>{d}</p></div>))}
        </div>
      </div></section>
      {stories.length > 0 && <section className="s"><div className="wrap"><h2 className="serif" style={{ marginBottom: 30 }}>Stories that <em>give hope</em></h2>
        <div className="grid g4" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))' }}>{stories.map((s) => (<div className="panel" key={s._id}><p>“{s.quote}”</p><p className="mono" style={{ marginTop: 14 }}>{s.name} · {s.role}</p></div>))}</div></div></section>}
      <section className="s"><div className="wrap" style={{ maxWidth: 820 }}>
        <h2 className="serif" style={{ marginBottom: 30 }}>Questions, <em>answered</em>.</h2>
        {faqs.map((f) => (<details key={f.question || f._id} style={{ borderTop: '1px solid var(--line)', padding: '20px 0' }}><summary style={{ cursor: 'pointer', font: '400 1.25rem Fraunces,serif' }}>{f.question}</summary><p style={{ color: 'var(--mut)', marginTop: 10 }}>{f.answer}</p></details>))}
      </div></section>
      <Footer />
    </>
  );
}
