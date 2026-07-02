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

    const days = parseInt(new URL(req.url).searchParams.get('days') || '30');
    const now = new Date();
    const since = new Date(); since.setDate(since.getDate() - days);
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(todayStart); weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const users = await User.find({ isActive: true }, 'name email role').lean();

    // Per-user totals for different periods
    const [todayCounts, weekCounts, monthCounts, periodCounts, allTimeCounts] = await Promise.all([
      Candidate.aggregate([{ $match: { createdAt: { $gte: todayStart } } }, { $group: { _id: '$createdBy', count: { $sum: 1 } } }]),
      Candidate.aggregate([{ $match: { createdAt: { $gte: weekStart } } }, { $group: { _id: '$createdBy', count: { $sum: 1 } } }]),
      Candidate.aggregate([{ $match: { createdAt: { $gte: monthStart } } }, { $group: { _id: '$createdBy', count: { $sum: 1 } } }]),
      Candidate.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: '$createdBy', count: { $sum: 1 } } }]),
      Candidate.aggregate([{ $group: { _id: '$createdBy', count: { $sum: 1 } } }]),
    ]);

    // Per-user per-day data (for streaks + daily chart)
    const dailyPerUser = await Candidate.aggregate([
      { $match: { createdAt: { $gte: since } } },
      { $group: { _id: { user: '$createdBy', date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } } }, count: { $sum: 1 } } },
      { $sort: { '_id.date': -1 } },
    ]);

    // Best single day per user
    const bestDays = await Candidate.aggregate([
      { $group: { _id: { user: '$createdBy', date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } } }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $group: { _id: '$_id.user', bestDay: { $first: '$count' }, bestDate: { $first: '$_id.date' } } },
    ]);

    const toMap = (arr: any[]) => new Map(arr.map((a: any) => [a._id?.toString(), a.count || 0]));
    const todayMap = toMap(todayCounts);
    const weekMap = toMap(weekCounts);
    const monthMap = toMap(monthCounts);
    const periodMap = toMap(periodCounts);
    const allTimeMap = toMap(allTimeCounts);
    const bestDayMap = new Map(bestDays.map((b: any) => [b._id?.toString(), { count: b.bestDay, date: b.bestDate }]));

    // Calculate working days in period for avg
    const workingDays = (from: Date, to: Date) => {
      let count = 0; const d = new Date(from);
      while (d <= to) { const day = d.getDay(); if (day !== 0 && day !== 6) count++; d.setDate(d.getDate() + 1); }
      return Math.max(1, count);
    };
    const periodWorkingDays = workingDays(since, now);
    const monthWorkingDays = workingDays(monthStart, now);

    // Calculate streak per user (consecutive working days with captures, counting back from today)
    const calcStreak = (userId: string) => {
      const userDays = dailyPerUser.filter((d: any) => d._id.user?.toString() === userId);
      const daySet = new Set(userDays.map((d: any) => d._id.date));
      let streak = 0;
      const d = new Date(todayStart);
      for (let i = 0; i < 90; i++) {
        const day = d.getDay();
        if (day !== 0 && day !== 6) { // Only count working days
          const dateStr = d.toISOString().split('T')[0];
          if (daySet.has(dateStr)) { streak++; }
          else if (i > 0) break; // Allow today to be 0 (day not over yet) but break on past gaps
        }
        d.setDate(d.getDate() - 1);
      }
      return streak;
    };

    // Build date range for chart
    const dateRange: string[] = [];
    for (let d = new Date(since); d <= now; d.setDate(d.getDate() + 1)) {
      dateRange.push(d.toISOString().split('T')[0]);
    }

    const recruiters = users.map((u: any) => {
      const uid = u._id.toString();
      const periodCount = periodMap.get(uid) || 0;
      const monthCount = monthMap.get(uid) || 0;
      const userDaily = dailyPerUser.filter((d: any) => d._id.user?.toString() === uid);
      const dailyMap = new Map(userDaily.map((d: any) => [d._id.date, d.count]));
      const best = bestDayMap.get(uid) || { count: 0, date: '' };

      return {
        name: u.name || 'Unknown',
        email: u.email || '',
        role: u.role,
        today: todayMap.get(uid) || 0,
        thisWeek: weekMap.get(uid) || 0,
        thisMonth: monthCount,
        period: periodCount,
        allTime: allTimeMap.get(uid) || 0,
        avgPerDay: Math.round((monthCount / monthWorkingDays) * 10) / 10,
        bestDay: best.count,
        bestDate: best.date,
        streak: calcStreak(uid),
        daily: dateRange.map(date => ({ date, count: dailyMap.get(date) || 0 })),
      };
    }).sort((a: any, b: any) => b.period - a.period);

    // Team totals
    const totalPeriod = recruiters.reduce((s: number, r: any) => s + r.period, 0);
    const totalToday = recruiters.reduce((s: number, r: any) => s + r.today, 0);
    const activeRecruiters = recruiters.filter((r: any) => r.period > 0).length;
    const teamAvgPerDay = Math.round((totalPeriod / periodWorkingDays) * 10) / 10;

    return NextResponse.json({
      success: true,
      data: {
        recruiters, dateRange, days,
        totals: { period: totalPeriod, today: totalToday, active: activeRecruiters, total: recruiters.length, avgPerDay: teamAvgPerDay },
      },
    });
  } catch (err) {
    console.error('Recruiter stats error:', err);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
