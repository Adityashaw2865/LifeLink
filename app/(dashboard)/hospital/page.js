import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import connectDB from '@/lib/db';
import Hospital from '@/models/Hospital';
import RecipientProfile from '@/models/RecipientProfile';
import Organ from '@/models/Organ';
import Transplant from '@/models/Transplant';
import HospitalForm from '@/components/forms/HospitalForm';
import HospitalConsole from '@/components/HospitalConsole';

export default async function HospitalPage() {
  const session = await getServerSession(authOptions);
  await connectDB();
  const h = await Hospital.findOne({ adminUser: session.user.id });
  const head = (<div><span className="mono">Transplant centre</span><h2 className="serif">Coordination <em>console</em></h2></div>);
  if (!h) return (<div className="grid">{head}<HospitalForm /></div>);
  if (h.status !== 'approved') return (<div className="grid">{head}<div className="panel"><h3>{h.name}</h3><span className={`tag ${h.status === 'rejected' ? 'bad' : 'warn'}`}>{h.status}</span><p style={{ color: 'var(--mut)', marginTop: 12 }}>{h.status === 'pending' ? 'An administrator is reviewing your application. You will be notified when it is approved.' : 'Your application was rejected. Please contact support.'}</p></div></div>);
  const [recipients, waiting, available, done] = await Promise.all([
    RecipientProfile.countDocuments({ hospital: h._id, status: { $ne: 'cancelled' } }), RecipientProfile.countDocuments({ hospital: h._id, status: 'waitlisted' }),
    Organ.countDocuments({ hospital: h._id, status: 'available', expiresAt: { $gt: new Date() } }), Transplant.countDocuments({ hospital: h._id, status: 'completed' }),
  ]);
  return (
    <div className="grid">
      {head}
      <div className="grid g4">{[['Recipients', recipients], ['On waiting list', waiting], ['Organs available', available], ['Transplants completed', done]].map(([l, n]) => (<div className="panel kpi" key={l}><span className="mono">{l}</span><b>{n}</b></div>))}</div>
      <HospitalConsole />
    </div>
  );
}
