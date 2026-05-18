import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import bcrypt from 'bcryptjs';
import connectDB from '@/lib/db';
import { authOptions } from '@/lib/auth';
import User from '@/models/User';
import { logActivity } from '@/lib/activity';

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any).role !== 'admin') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();
    const body = await req.json();

    const updateData: any = {};
    if (body.name) updateData.name = body.name;
    if (body.role) updateData.role = body.role;
    if (typeof body.isActive === 'boolean') updateData.isActive = body.isActive;
    if (body.password) updateData.password = await bcrypt.hash(body.password, 12);

    const user = await User.findByIdAndUpdate(params.id, updateData, { new: true, select: '-password' });
    if (!user) return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });

    await logActivity({
      userId: (session.user as any).id,
      userName: session.user?.name || '',
      action: 'user_updated',
      entityType: 'user',
      entityId: params.id,
      metadata: { updatedFields: Object.keys(updateData) },
    });

    return NextResponse.json({ success: true, data: user });
  } catch (err) {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
