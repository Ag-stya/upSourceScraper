import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import bcrypt from 'bcryptjs';
import connectDB from '@/lib/db';
import { authOptions, isAllowedEmail } from '@/lib/auth';
import User from '@/models/User';
import { logActivity } from '@/lib/activity';

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any).role !== 'admin') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { name, email, password, role = 'recruiter' } = body;

    if (!name || !email || !password) {
      return NextResponse.json(
        { success: false, error: 'Name, email, and password are required' },
        { status: 400 }
      );
    }

    if (!isAllowedEmail(email)) {
      return NextResponse.json(
        { success: false, error: 'Only @posterity.in email addresses are allowed' },
        { status: 400 }
      );
    }

    await connectDB();

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return NextResponse.json(
        { success: false, error: 'User with this email already exists' },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role,
    });

    await logActivity({
      userId: (session.user as any).id,
      userName: session.user?.name || '',
      action: 'user_created',
      entityType: 'user',
      entityId: user._id.toString(),
      metadata: { email, role },
    });

    return NextResponse.json({
      success: true,
      data: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err: any) {
    console.error('Register error:', err);
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
