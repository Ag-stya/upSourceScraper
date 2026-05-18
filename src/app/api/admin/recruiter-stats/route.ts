import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import connectDB from '@/lib/db';
import { authOptions } from '@/lib/auth';
import Candidate from '@/models/Candidate';
import User from '@/models/User';

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any).role !== 'admin')
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    await connectDB();
    const days = parseInt(new URL(req.url).searchParams.get('days') || '7');
    const since = new Date(); since.setDate(since.getDate() - days);
    const users = await User.find({}, 'name email role avatar').lean();
    const perUser = await Candidate.aggregate([
      { $match: { createdAt: { $gte: since } } },
      { $group: { _id: '$createdBy', total: { $sum: 1 } } },
      { $sort: { total: -1 } },
    ]);
    const dailyPerUser = await Candidate.aggregate([
      { $match: { createdAt: { $gte: since } } },
      { $group: { _id: { user: '$createdBy', date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } } }, count: { $sum: 1 } } },
      { $sort: { '_id.date': 1 } },
    ]);
    const userMap = new Map(users.map((u: any) => [u._id.toString(), u]));
    const dateRange: string[] = [];
    for (let d = new Date(since); d <= new Date(); d.setDate(d.getDate() + 1))
      dateRange.push(d.toISOString().split('T')[0]);
    const recruiters = perUser.map((pu: any) => {
      const user = userMap.get(pu._id?.toString());
      const userDaily = dailyPerUser.filter((d: any) => d._id.user?.toString() === pu._id?.toString());
      const dailyMap = new Map(userDaily.map((d: any) => [d._id.date, d.count]));
      return { name: user?.name || 'Unknown', email: user?.email || '', avatar: user?.avatar || '',
        total: pu.total, daily: dateRange.map(date => ({ date, count: dailyMap.get(date) || 0 })) };
    });
    return NextResponse.json({ success: true, data: { recruiters, totalCandidates: perUser.reduce((s: number, p: any) => s + p.total, 0), days } });
  } catch (err) { console.error(err); return NextResponse.json({ success: false }, { status: 500 }); }
}
