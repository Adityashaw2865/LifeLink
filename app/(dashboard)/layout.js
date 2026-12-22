import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import Logo from '@/components/Logo';
import ThemeToggle from '@/components/ThemeToggle';
import NotificationBell from '@/components/NotificationBell';
import SignOut from '@/components/SignOut';

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({ children }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/login');
  return (
    <>
      <nav className="top"><div className="wrap">
        <Link className="brand" href="/"><Logo />LifeLink</Link>
        <span className="mono">{session.user.role} · {session.user.name}</span>
        <div className="row"><Link className="btn out sm" href="/hospitals">Hospitals</Link><Link className="btn out sm" href="/awareness">Learn</Link><NotificationBell /><ThemeToggle /><SignOut /></div>
      </div></nav>
      <main className="wrap" style={{ padding: '32px 0 80px' }}>{children}</main>
    </>
  );
}
