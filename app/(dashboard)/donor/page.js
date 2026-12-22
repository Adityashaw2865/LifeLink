import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import connectDB from '@/lib/db';
import DonorProfile from '@/models/DonorProfile';
import PledgeForm from '@/components/forms/PledgeForm';
import DonorActions from '@/components/DonorActions';

export default async function DonorPage() {
  const session = await getServerSession(authOptions);
  await connectDB();
  const raw = await DonorProfile.findOne({ user: session.user.id });
  const p = raw ? JSON.parse(JSON.stringify(raw)) : null;
  const done = p ? [p.dob, p.bloodGroup, p.organs?.length, p.nextOfKin?.name, p.status === 'verified'].filter(Boolean).length * 20 : 0;
  return (
    <div className="grid">
      <div><span className="mono">Donor workspace</span><h2 className="serif">Hello, <em>{session.user.name.split(' ')[0]}</em></h2></div>
      {!p || p.status === 'withdrawn' ? <PledgeForm /> : (<>
        <div className="grid g2">
          <div className="panel"><h3>Your pledge</h3>
            <p className="mono">Donor ID · {p.donorId} · Blood {p.bloodGroup}</p>
            <div className="row" style={{ margin: '14px 0' }}>{p.organs.map((o) => <span className="tag ok" key={o}>{o}</span>)}</div>
            <span className={`tag ${p.status === 'verified' ? 'ok' : 'warn'}`}>{p.status}</span>
          </div>
          <div className="panel"><h3>Profile completion</h3><b className="serif" style={{ fontSize: '3rem' }}>{done}%</b><div className="bar" style={{ marginTop: 10 }}><i style={{ width: `${done}%` }} /></div></div>
        </div>
        <DonorActions />
        <PledgeForm initial={p} />
      </>)}
    </div>
  );
}
