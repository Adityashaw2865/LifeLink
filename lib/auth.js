import CredentialsProvider from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import connectDB from '@/lib/db';
import User from '@/models/User';

const needs2FA = (role) => ['hospital', 'admin'].includes(role) && process.env.REQUIRE_2FA !== 'false';

export const authOptions = {
  session: { strategy: 'jwt', maxAge: 60 * 60 * 8 },
  pages: { signIn: '/login' },
  providers: [
    CredentialsProvider({
      name: 'Email and password',
      credentials: { email: {}, password: {}, otp: {} },
      async authorize(c) {
        await connectDB();
        const user = await User.findOne({ email: String(c?.email || '').toLowerCase() })
          .select('+passwordHash +otpHash +otpExpires');
        if (!user || user.status === 'blocked') return null;
        if (!(await bcrypt.compare(String(c.password || ''), user.passwordHash))) return null;
        if (needs2FA(user.role)) {
          const valid = c.otp && user.otpHash && user.otpExpires > Date.now() && (await bcrypt.compare(String(c.otp), user.otpHash));
          if (!valid) return null;
          user.otpHash = undefined; user.otpExpires = undefined; // one-time use
        }
        user.lastLoginAt = new Date();
        await user.save();
        return { id: String(user._id), name: user.name, email: user.email, role: user.role, status: user.status };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) { if (user) { token.id = user.id; token.role = user.role; token.status = user.status; } return token; },
    async session({ session, token }) { session.user.id = token.id; session.user.role = token.role; session.user.status = token.status; return session; },
  },
};
export { needs2FA };
