import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth-helper';

// GET /api/auth/check — verify auth via session or X-Session-Token
export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (user) {
      return NextResponse.json({ success: true, user });
    }
    return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });
  } catch (err) {
    return NextResponse.json({ success: false, error: 'Auth check failed' }, { status: 500 });
  }
}
