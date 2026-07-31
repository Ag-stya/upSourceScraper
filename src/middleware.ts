import { withAuth } from 'next-auth/middleware';

export default withAuth({
  pages: {
    signIn: '/login',
  },
});

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/candidates/:path*',
    '/duplicates/:path*',
    '/export/:path*',
    '/admin/:path*', '/profile', '/my-captures',
  ],
};
