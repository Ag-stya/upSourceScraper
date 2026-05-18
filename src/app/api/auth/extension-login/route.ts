import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { SignJWT } from 'jose';
import connectDB from '@/lib/db';
import User from '@/models/User';
import { isAllowedEmail } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();
    if (!email || !password) return NextResponse.json({ success: false, error: 'Email and password required' }, { status: 400 });
    if (!isAllowedEmail(email)) return NextResponse.json({ success: false, error: 'Only @posterity.in emails allowed' }, { status: 400 });

    await connectDB();
    const user = await User.findOne({ email: email.toLowerCase(), isActive: true });
    if (!user) return NextResponse.json({ success: false, error: 'Invalid credentials' }, { status: 401 });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return NextResponse.json({ success: false, error: 'Invalid credentials' }, { status: 401 });

    const secret = new TextEncoder().encode(process.env.NEXTAUTH_SECRET || 'fallback');
    const token = await new SignJWT({ id: user._id.toString(), name: user.name, email: user.email, role: user.role })
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime('7d')
      .sign(secret);

    return NextResponse.json({ success: true, token, user: { name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    console.error('Extension login error:', err);
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
