import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import connectDB from './db';
import User from '@/models/User';
import ActivityLog from '@/models/ActivityLog';
 
const ALLOWED_DOMAINS = (process.env.ALLOWED_EMAIL_DOMAINS || 'posterity.in')
  .split(',')
  .map((d) => d.trim().toLowerCase())
  .filter(Boolean);
 
export function isAllowedEmail(email: string): boolean {
  const cleanEmail = String(email || '').toLowerCase().trim();
  const domain = cleanEmail.split('@')[1]?.toLowerCase();
  return !!domain && ALLOWED_DOMAINS.includes(domain);
}
 
export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'Posterity Email',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
 
      async authorize(credentials) {
        try {
          console.log('[AUTH] authorize called');
 
          const email = String(credentials?.email || '').toLowerCase().trim();
          const password = String(credentials?.password || '').trim();
 
          console.log('[AUTH] email:', email);
          console.log('[AUTH] password present:', !!password);
 
          if (!email || !password) {
            console.log('[AUTH] missing email/password');
            return null;
          }
 
          if (!isAllowedEmail(email)) {
            console.log('[AUTH] email domain not allowed:', email);
            return null;
          }
 
          await connectDB();
 
          const user = await User.findOne({ email }).select('+password');
 
          console.log('[AUTH] user found:', !!user);
          console.log('[AUTH] user active:', user?.isActive);
          console.log('[AUTH] db email:', user?.email);
 
          if (!user) {
            return null;
          }
 
          if (user.isActive === false) {
            console.log('[AUTH] user inactive');
            return null;
          }
 
          const isValid = await bcrypt.compare(password, user.password);
 
          console.log('[AUTH] password match:', isValid);
 
          if (!isValid) {
            return null;
          }
 
          await User.updateOne(
            { _id: user._id },
            { $set: { lastLogin: new Date() } }
          );
 
          // Activity logging should never block login.
          try {
            await ActivityLog.create({
              userId: user._id,
              userName: user.name,
              action: 'user_login',
              entityType: 'user',
              entityId: user._id,
              metadata: {
                email: user.email,
                loginAt: new Date(),
              },
            });
          } catch (logError) {
            console.warn('[AUTH] activity log failed, login still allowed:', logError);
          }
 
          console.log('[AUTH] login success:', user.email);
 
          return {
            id: user._id.toString(),
            name: user.name,
            email: user.email,
            role: user.role,
          };
        } catch (error) {
          console.error('[AUTH] authorize crashed:', error);
          return null;
        }
      },
    }),
  ],
 
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as any).role;
      }
 
      return token;
    },
 
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.id;
        (session.user as any).role = token.role;
      }
 
      return session;
    },
  },
 
  pages: {
    signIn: '/login',
  },
 
  session: {
    strategy: 'jwt',
    maxAge: 24 * 60 * 60,
  },
 
  secret: process.env.NEXTAUTH_SECRET,
};
 
export default authOptions;
 