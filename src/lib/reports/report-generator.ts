import connectDB from '../db';
import Candidate from '@/models/Candidate';
import User from '@/models/User';
import ImportEvent from '@/models/ImportEvent';

// ─── Helpers ────────────────────────────────────────────────
function startOfDay(d: Date) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
function startOfWeek(d: Date) { const s = startOfDay(d); s.setDate(s.getDate() - ((s.getDay() + 6) % 7)); return s; } // Monday
function startOfMonth(d: Date) { return new Date(d.getFullYear(), d.getMonth(), 1); }
function prevWeekStart(d: Date) { const s = startOfWeek(d); s.setDate(s.getDate() - 7); return s; }
function prevMonthStart(d: Date) { return new Date(d.getFullYear(), d.getMonth() - 1, 1); }
function prevMonthEnd(d: Date) { return new Date(d.getFullYear(), d.getMonth(), 0, 23, 59, 59); }
function formatDateIST(d: Date) { return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }); }
function daysBetween(a: Date, b: Date) { return Math.max(1, Math.ceil((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24))); }
function weekdaysBetween(a: Date, b: Date) { let count = 0; const d = new Date(a); while (d <= b) { const day = d.getDay(); if (day !== 0 && day !== 6) count++; d.setDate(d.getDate() + 1); } return Math.max(1, count); }

interface RecruiterStats {
  userId: string; name: string; email: string;
  today: number; thisWeek: number; thisMonth: number; allTime: number;
  bestDay: number; avgPerDay: number;
  rankToday: number; rankWeek: number; rankMonth: number;
  target: number;
}

async function getAllRecruiterStats() {
  await connectDB();
  const now = new Date();
  const todayStart = startOfDay(now);
  const weekStart = startOfWeek(now);
  const monthStart = startOfMonth(now);

  const users = await User.find({ isActive: true }, 'name email role').lean();

  // Per-user counts for each period
  const [todayCounts, weekCounts, monthCounts, allTimeCounts] = await Promise.all([
    Candidate.aggregate([{ $match: { createdAt: { $gte: todayStart } } }, { $group: { _id: '$createdBy', count: { $sum: 1 } } }]),
    Candidate.aggregate([{ $match: { createdAt: { $gte: weekStart } } }, { $group: { _id: '$createdBy', count: { $sum: 1 } } }]),
    Candidate.aggregate([{ $match: { createdAt: { $gte: monthStart } } }, { $group: { _id: '$createdBy', count: { $sum: 1 } } }]),
    Candidate.aggregate([{ $group: { _id: '$createdBy', count: { $sum: 1 } } }]),
  ]);

  // Best single day per user (ever)
  const bestDays = await Candidate.aggregate([
    { $group: { _id: { user: '$createdBy', date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } } }, count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $group: { _id: '$_id.user', bestDay: { $first: '$count' } } },
  ]);

  const toMap = (arr: any[]) => new Map(arr.map((a: any) => [a._id?.toString(), a.count || a.bestDay || 0]));
  const todayMap = toMap(todayCounts);
  const weekMap = toMap(weekCounts);
  const monthMap = toMap(monthCounts);
  const allTimeMap = toMap(allTimeCounts);
  const bestDayMap = toMap(bestDays);

  const workingDaysThisMonth = weekdaysBetween(monthStart, now);

  const stats: RecruiterStats[] = users.map((u: any) => {
    const uid = u._id.toString();
    const monthCount = monthMap.get(uid) || 0;
    return {
      userId: uid, name: u.name || 'Unknown', email: u.email || '',
      today: todayMap.get(uid) || 0,
      thisWeek: weekMap.get(uid) || 0,
      thisMonth: monthCount,
      allTime: allTimeMap.get(uid) || 0,
      bestDay: bestDayMap.get(uid) || 0,
      avgPerDay: Math.round((monthCount / workingDaysThisMonth) * 10) / 10,
      rankToday: 0, rankWeek: 0, rankMonth: 0,
      target: Math.ceil((monthCount / workingDaysThisMonth) * 1.1 * workingDaysThisMonth), // 10% increment
    };
  });

  // Sort and assign ranks
  const rankBy = (key: 'today' | 'thisWeek' | 'thisMonth', rankKey: 'rankToday' | 'rankWeek' | 'rankMonth') => {
    const sorted = [...stats].sort((a, b) => b[key] - a[key]);
    sorted.forEach((s, i) => { const found = stats.find(r => r.userId === s.userId); if (found) found[rankKey] = i + 1; });
  };
  rankBy('today', 'rankToday');
  rankBy('thisWeek', 'rankWeek');
  rankBy('thisMonth', 'rankMonth');

  return { stats, now, todayStart, weekStart, monthStart };
}

// ─── INDIVIDUAL DAILY REPORT ────────────────────────────────
export async function generateIndividualReport(userEmail: string) {
  const { stats, now, weekStart, monthStart } = await getAllRecruiterStats();
  const me = stats.find(s => s.email === userEmail);
  if (!me) return null;

  const top3Week = [...stats].sort((a, b) => b.thisWeek - a.thisWeek).slice(0, 3);
  const totalTeam = stats.length;
  const teamTotalToday = stats.reduce((s, r) => s + r.today, 0);

  return {
    user: me, top3Week, totalTeam, teamTotalToday,
    periodLabel: formatDateIST(now),
    weekLabel: `${formatDateIST(weekStart)} – ${formatDateIST(now)}`,
    monthLabel: now.toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' }),
  };
}

// ─── DIRECTOR WEEKLY REPORT ─────────────────────────────────
export async function generateDirectorWeeklyReport() {
  await connectDB();
  const now = new Date();
  const weekStart = prevWeekStart(now);
  const weekEnd = startOfWeek(now);

  const weekLabel = `${formatDateIST(weekStart)} – ${formatDateIST(new Date(weekEnd.getTime() - 86400000))}`;

  const totalNew = await Candidate.countDocuments({ createdAt: { $gte: weekStart, $lt: weekEnd } });
  const dupes = await ImportEvent.countDocuments({ dedupeResult: 'exact_duplicate', capturedAt: { $gte: weekStart, $lt: weekEnd } });
  const totalVault = await Candidate.countDocuments();

  const perUser = await Candidate.aggregate([
    { $match: { createdAt: { $gte: weekStart, $lt: weekEnd } } },
    { $group: { _id: '$createdBy', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
    { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
    { $project: { name: { $ifNull: ['$user.name', 'Unknown'] }, email: { $ifNull: ['$user.email', ''] }, count: 1, _id: 0 } },
  ]);

  // Per-day breakdown for the week
  const dailyTotals = await Candidate.aggregate([
    { $match: { createdAt: { $gte: weekStart, $lt: weekEnd } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);

  const activeRecruiters = perUser.length;
  const allUsers = await User.countDocuments({ isActive: true });
  const workingDays = weekdaysBetween(weekStart, new Date(weekEnd.getTime() - 86400000));
  const avgPerDay = Math.round((totalNew / workingDays) * 10) / 10;
  const avgPerRecruiter = activeRecruiters > 0 ? Math.round((totalNew / activeRecruiters) * 10) / 10 : 0;

  // Previous week for comparison
  const prevStart = new Date(weekStart); prevStart.setDate(prevStart.getDate() - 7);
  const prevTotal = await Candidate.countDocuments({ createdAt: { $gte: prevStart, $lt: weekStart } });
  const wowChange = prevTotal > 0 ? Math.round(((totalNew - prevTotal) / prevTotal) * 100) : 0;

  // Source breakdown
  const sources = await Candidate.aggregate([
    { $match: { createdAt: { $gte: weekStart, $lt: weekEnd }, sourcePlatform: { $exists: true } } },
    { $group: { _id: '$sourcePlatform', count: { $sum: 1 } } },
  ]);

  const top3 = perUser.slice(0, 3);
  const bottom3 = perUser.length > 3 ? perUser.slice(-3).reverse() : [];

  return {
    weekLabel, totalNew, dupes, totalVault, perUser, dailyTotals,
    activeRecruiters, allUsers, workingDays, avgPerDay, avgPerRecruiter,
    prevTotal, wowChange, sources, top3, bottom3,
  };
}

// ─── DIRECTOR MONTHLY REPORT ────────────────────────────────
export async function generateDirectorMonthlyReport() {
  await connectDB();
  const now = new Date();
  const monthStart = prevMonthStart(now);
  const monthEnd = prevMonthEnd(now);
  const monthLabel = monthStart.toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });

  const totalNew = await Candidate.countDocuments({ createdAt: { $gte: monthStart, $lte: monthEnd } });
  const dupes = await ImportEvent.countDocuments({ dedupeResult: 'exact_duplicate', capturedAt: { $gte: monthStart, $lte: monthEnd } });
  const totalVault = await Candidate.countDocuments();

  const perUser = await Candidate.aggregate([
    { $match: { createdAt: { $gte: monthStart, $lte: monthEnd } } },
    { $group: { _id: '$createdBy', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
    { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
    { $project: { name: { $ifNull: ['$user.name', 'Unknown'] }, email: { $ifNull: ['$user.email', ''] }, count: 1, _id: 0 } },
  ]);

  // Weekly breakdown within the month
  const weeklyTotals = await Candidate.aggregate([
    { $match: { createdAt: { $gte: monthStart, $lte: monthEnd } } },
    { $group: { _id: { $isoWeek: '$createdAt' }, count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);

  const activeRecruiters = perUser.length;
  const allUsers = await User.countDocuments({ isActive: true });
  const workingDays = weekdaysBetween(monthStart, monthEnd);
  const avgPerDay = Math.round((totalNew / workingDays) * 10) / 10;
  const avgPerWeek = Math.round((totalNew / Math.max(1, weeklyTotals.length)) * 10) / 10;
  const avgPerRecruiter = activeRecruiters > 0 ? Math.round((totalNew / activeRecruiters) * 10) / 10 : 0;

  // Previous month comparison
  const prevMonthS = new Date(monthStart); prevMonthS.setMonth(prevMonthS.getMonth() - 1);
  const prevMonthE = new Date(monthStart.getTime() - 1);
  const prevTotal = await Candidate.countDocuments({ createdAt: { $gte: prevMonthS, $lte: prevMonthE } });
  const momChange = prevTotal > 0 ? Math.round(((totalNew - prevTotal) / prevTotal) * 100) : 0;

  const sources = await Candidate.aggregate([
    { $match: { createdAt: { $gte: monthStart, $lte: monthEnd }, sourcePlatform: { $exists: true } } },
    { $group: { _id: '$sourcePlatform', count: { $sum: 1 } } },
  ]);

  const top3 = perUser.slice(0, 3);
  const bottom3 = perUser.length > 3 ? perUser.slice(-3).reverse() : [];

  return {
    monthLabel, totalNew, dupes, totalVault, perUser, weeklyTotals,
    activeRecruiters, allUsers, workingDays, avgPerDay, avgPerWeek, avgPerRecruiter,
    prevTotal, momChange, sources, top3, bottom3,
  };
}
