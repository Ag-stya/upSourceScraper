import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import connectDB from '@/lib/db';
import { authOptions } from '@/lib/auth';
import User from '@/models/User';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ success: false }, { status: 401 });
  await connectDB();
  const user = await User.findById((session.user as any).id, '-password').lean();
  return NextResponse.json({ success: true, data: user });
}

export async function PUT(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ success: false }, { status: 401 });
  await connectDB();
  const body = await req.json();
  const updates: any = {};
  if (body.name) updates.name = body.name;
  if (body.avatar !== undefined) updates.avatar = body.avatar;
  if (body.phone) updates.phone = body.phone;
  if (body.department) updates.department = body.department;
  const user = await User.findByIdAndUpdate((session.user as any).id, updates, { new: true, select: '-password' });
  return NextResponse.json({ success: true, data: user });
}
