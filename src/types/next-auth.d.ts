import 'next-auth';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      name: string;
      email: string;
      role: 'admin' | 'recruiter';
    };
  }

  interface User {
    id: string;
    role: 'admin' | 'recruiter';
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string;
    role: 'admin' | 'recruiter';
  }
}
