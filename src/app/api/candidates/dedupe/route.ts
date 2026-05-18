import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import connectDB from '@/lib/db';
import { authOptions } from '@/lib/auth';
import { checkDuplicate } from '@/lib/dedupe';

// POST /api/candidates/dedupe — check for duplicates without saving
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    await connectDB();
    const body = await req.json();
    const result = await checkDuplicate(body);

    return NextResponse.json({ success: true, data: result });
  } catch (err) {
    console.error('Dedupe check error:', err);
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
