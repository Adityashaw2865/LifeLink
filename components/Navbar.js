import Link from 'next/link';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import Logo from '@/components/Logo';
import ThemeToggle from '@/components/ThemeToggle';

export default async function Navbar() {
  const session = await getServerSession(authOptions);
  return (
    <nav className="top"><div className="wrap">
      <Link className="brand" href="/" aria-label="LifeLink home"><Logo />LifeLink</Link>
      <div className="links"><Link href="/#how">Process</Link><Link href="/hospitals">Hospitals</Link><Link href="/awareness">Learn</Link></div>
      <div className="row">
        <ThemeToggle />
        {session ? <Link className="btn" href={`/${session.user.role}`}>Dashboard</Link> : <><Link className="btn out" href="/login">Sign in</Link><Link className="btn acc" href="/register">Pledge now</Link></>}
      </div>
    </div></nav>
  );
}
