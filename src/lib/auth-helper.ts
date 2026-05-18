import { getServerSession } from 'next-auth';
import { jwtVerify } from 'jose';
import { authOptions } from './auth';

export async function getAuthUser(req: Request) {
  // 1. Try normal NextAuth session (browser cookies)
  try {
    const session = await getServerSession(authOptions);
    if (session?.user) {
      return {
        id: (session.user as any).id,
        name: session.user.name || '',
        email: session.user.email || '',
        role: (session.user as any).role,
      };
    }
  } catch {}

  // 2. Try X-Session-Token header (Chrome extension JWT)
  const token = req.headers.get('x-session-token');
  if (token) {
    try {
      const secret = new TextEncoder().encode(process.env.NEXTAUTH_SECRET || 'fallback');
      const { payload } = await jwtVerify(token, secret);
      if (payload?.id) {
        return {
          id: payload.id as string,
          name: (payload.name || '') as string,
          email: (payload.email || '') as string,
          role: (payload.role || 'recruiter') as string,
        };
      }
    } catch (err) {
      console.error('[UpSource] Extension token verify failed:', err);
    }
  }

  return null;
}
