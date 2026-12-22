import { withAuth } from 'next-auth/middleware';
import { NextResponse } from 'next/server';

// Role-based route protection: /donor needs a donor, /hospital needs a hospital, and so on.
// Admins may open every dashboard.
export default withAuth(
  function middleware(req) {
    const role = req.nextauth.token?.role;
    const area = req.nextUrl.pathname.split('/')[1];
    if (role !== 'admin' && role !== area) {
      return NextResponse.redirect(new URL(`/${role || 'login'}`, req.url));
    }
  },
  { callbacks: { authorized: ({ token }) => !!token } }
);

export const config = { matcher: ['/donor/:path*', '/recipient/:path*', '/hospital/:path*', '/admin/:path*'] };
