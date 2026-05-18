import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import connectDB from '@/lib/db';
import { authOptions } from '@/lib/auth';
import Candidate from '@/models/Candidate';
import ImportEvent from '@/models/ImportEvent';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    await connectDB();

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(todayStart); weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const leaderboardPipeline = (matchStage: any) => [
      ...(matchStage ? [{ $match: matchStage }] : []),
      { $group: { _id: '$createdBy', count: { $sum: 1 } } },
      { $sort: { count: -1 } }, { $limit: 10 },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
      { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
      { $project: { name: { $ifNull: ['$user.name', 'Unknown'] }, count: 1, _id: 0 } },
    ];

    const [
      totalCandidates, addedToday, addedThisWeek, addedThisMonth,
      naukriCandidates, duplicatesPrevented,
      topSkillsAgg, topLocationsAgg, topSourcesAgg, recentCaptures,
      lbTotal, lbToday, lbWeek, lbMonth,
    ] = await Promise.all([
      Candidate.countDocuments(),
      Candidate.countDocuments({ createdAt: { $gte: todayStart } }),
      Candidate.countDocuments({ createdAt: { $gte: weekStart } }),
      Candidate.countDocuments({ createdAt: { $gte: monthStart } }),
      Candidate.countDocuments({ sourcePlatform: { $regex: /naukri/i } }),
      ImportEvent.countDocuments({ dedupeResult: 'exact_duplicate' }),
      Candidate.aggregate([{ $unwind: '$skills' }, { $group: { _id: '$skills', count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 10 }, { $project: { skill: '$_id', count: 1, _id: 0 } }]),
      Candidate.aggregate([{ $match: { currentLocation: { $exists: true, $ne: '' } } }, { $group: { _id: '$currentLocation', count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 10 }, { $project: { location: '$_id', count: 1, _id: 0 } }]),
      Candidate.aggregate([{ $match: { sourcePlatform: { $exists: true, $ne: '' } } }, { $group: { _id: '$sourcePlatform', count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 10 }, { $project: { source: '$_id', count: 1, _id: 0 } }]),
      ImportEvent.find().populate('capturedBy', 'name').populate('candidateId', 'name email').sort({ capturedAt: -1 }).limit(10).lean(),
      Candidate.aggregate(leaderboardPipeline(null)),
      Candidate.aggregate(leaderboardPipeline({ createdAt: { $gte: todayStart } })),
      Candidate.aggregate(leaderboardPipeline({ createdAt: { $gte: weekStart } })),
      Candidate.aggregate(leaderboardPipeline({ createdAt: { $gte: monthStart } })),
    ]);

    return NextResponse.json({ success: true, data: {
      totalCandidates, addedToday, addedThisWeek, addedThisMonth,
      naukriCandidates, duplicatesPrevented,
      topSkills: topSkillsAgg, topLocations: topLocationsAgg, topSources: topSourcesAgg,
      recentCaptures,
      leaderboard: { total: lbTotal, today: lbToday, week: lbWeek, month: lbMonth },
    }});
  } catch (err) { console.error('Dashboard stats error:', err); return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 }); }
}
