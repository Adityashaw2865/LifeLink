import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import connectDB from '@/lib/db';
import RecipientProfile from '@/models/RecipientProfile';
import RecipientForm from '@/components/forms/RecipientForm';

const STEPS = ['registered', 'verified', 'waitlisted', 'matched', 'surgery', 'recovery'];
const idx = (s) => (s === 'verified' ? 2 : STEPS.indexOf(s)); // "verified" and "waitlisted" are shown together

export default async function RecipientPage() {
  const session = await getServerSession(authOptions);
  await connectDB();
  const raw = await RecipientProfile.findOne({ user: session.user.id }).populate('hospital', 'name city');
  const p = raw ? JSON.parse(JSON.stringify(raw)) : null;
  const cur = p ? idx(p.status) : -1;
  return (
    <div className="grid">
      <div><span className="mono">Recipient portal</span><h2 className="serif">Hello, <em>{session.user.name.split(' ')[0]}</em></h2></div>
      {!p ? <RecipientForm /> : (<>
        <div className="panel ov"><h3>Your journey</h3>
          {p.status === 'cancelled' ? <span className="tag bad">Request cancelled</span> : (
            <div className="steps">{STEPS.map((s, i) => (<div key={s} className={i < cur ? 'd' : i === cur ? 'c' : ''}><i>{i < cur ? '✓' : i + 1}</i>{s}</div>))}</div>)}
        </div>
        <div className="grid g2">
          <div className="panel"><h3>Waiting time</h3><b className="serif" style={{ fontSize: '3rem' }}>{p.waitingDays} days</b><p className="mono">Listed since {new Date(p.registeredAt).toLocaleDateString('en-IN')}</p></div>
          <div className="panel"><h3>Medical request</h3>
            {[['Organ required', p.organNeeded], ['Blood group', p.bloodGroup], ['Urgency', `${p.urgency} / 5`], ['Diagnosis', p.diagnosis], ['Hospital', p.hospital ? `${p.hospital.name}, ${p.hospital.city}` : 'Not assigned']]
              .map(([k, v]) => (<div key={k} className="row" style={{ justifyContent: 'space-between', padding: '8px 0', borderTop: '1px solid var(--line)' }}><span style={{ color: 'var(--mut)' }}>{k}</span><b style={{ fontWeight: 500 }}>{v}</b></div>))}
          </div>
        </div>
      </>)}
    </div>
  );
}
