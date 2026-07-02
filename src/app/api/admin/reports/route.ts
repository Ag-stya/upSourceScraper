import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import connectDB from '@/lib/db';
import { authOptions } from '@/lib/auth';
import { sendReport } from '@/lib/reports/scheduler';
import ReportSubscription from '@/models/ReportSubscription';
import ReportHistory from '@/models/ReportHistory';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as any).role !== 'admin')
    return NextResponse.json({ success: false }, { status: 401 });
  await connectDB();
  const [history, subscriptions] = await Promise.all([
    ReportHistory.find().sort({ sentAt: -1 }).limit(30).lean(),
    ReportSubscription.find({ isActive: true }).sort({ reportType: 1, email: 1 }).lean(),
  ]);
  return NextResponse.json({ success: true, data: { history, subscriptions } });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as any).role !== 'admin')
    return NextResponse.json({ success: false }, { status: 401 });

  const body = await req.json();
  await connectDB();

  if (body.action === 'trigger') {
    const type = body.type;
    if (!['individual_daily', 'director_weekly', 'director_monthly', 'daily', 'weekly', 'monthly'].includes(type))
      return NextResponse.json({ success: false, error: 'Invalid type' }, { status: 400 });
    const result = await sendReport(type, session.user?.name || 'admin');
    return NextResponse.json({ success: true, ...result });
  }

  if (body.action === 'subscribe') {
    const { email, reportType } = body;
    if (!email || !reportType) return NextResponse.json({ success: false, error: 'Missing fields' }, { status: 400 });
    try {
      await ReportSubscription.updateOne(
        { email: email.toLowerCase().trim(), reportType },
        { $set: { isActive: true, addedBy: (session.user as any).id } },
        { upsert: true }
      );
      return NextResponse.json({ success: true, message: `${email} subscribed to ${reportType}` });
    } catch (err: any) {
      return NextResponse.json({ success: false, error: err.message }, { status: 400 });
    }
  }

  if (body.action === 'unsubscribe') {
    await ReportSubscription.deleteOne({ _id: body.id });
    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 400 });
}
