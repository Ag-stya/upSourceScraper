import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import connectDB from '@/lib/db';
import { authOptions } from '@/lib/auth';
import Candidate from '@/models/Candidate';

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    await connectDB();
    const userId = (session.user as any).id;
    const url = new URL(req.url);
    const dateFrom = url.searchParams.get('from');
    const dateTo = url.searchParams.get('to');
    const preset = url.searchParams.get('preset'); // today, yesterday, thisWeek, thisMonth
    const page = parseInt(url.searchParams.get('page') || '1');
    const limit = parseInt(url.searchParams.get('limit') || '50');
    const format = url.searchParams.get('format'); // csv

    // Build date filter
    const now = new Date();
    let dateFilter: any = {};

    if (preset === 'today') {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      dateFilter = { $gte: start };
    } else if (preset === 'yesterday') {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
      const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      dateFilter = { $gte: start, $lt: end };
    } else if (preset === 'thisWeek') {
      const start = new Date(now);
      start.setDate(start.getDate() - ((start.getDay() + 6) % 7)); // Monday
      start.setHours(0, 0, 0, 0);
      dateFilter = { $gte: start };
    } else if (preset === 'thisMonth') {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      dateFilter = { $gte: start };
    } else if (preset === 'last7') {
      const start = new Date(now); start.setDate(start.getDate() - 7);
      dateFilter = { $gte: start };
    } else if (preset === 'last30') {
      const start = new Date(now); start.setDate(start.getDate() - 30);
      dateFilter = { $gte: start };
    } else if (dateFrom || dateTo) {
      if (dateFrom) dateFilter.$gte = new Date(dateFrom + 'T00:00:00');
      if (dateTo) dateFilter.$lte = new Date(dateTo + 'T23:59:59');
    } else {
      // Default: today
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      dateFilter = { $gte: start };
    }

    const query: any = { createdBy: userId };
    if (Object.keys(dateFilter).length > 0) query.createdAt = dateFilter;

    // CSV export
    if (format === 'csv') {
      const candidates = await Candidate.find(query)
        .select('name email mobile currentEmployer currentDesignation totalExperience currentCtc currentLocation highestDegree noticePeriod skills sourcePlatform createdAt')
        .sort({ createdAt: -1 })
        .lean();

      const headers = ['Name', 'Email', 'Mobile', 'Employer', 'Designation', 'Experience', 'CTC', 'Location', 'Degree', 'Notice Period', 'Skills', 'Source', 'Added On'];
      const rows = candidates.map((c: any) => [
        c.name || '', c.email || '', c.mobile || '', c.currentEmployer || '', c.currentDesignation || '',
        c.totalExperience || '', c.currentCtc || '', c.currentLocation || '', c.highestDegree || '',
        c.noticePeriod || '', (c.skills || []).join('; '), c.sourcePlatform || '',
        new Date(c.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }),
      ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(','));

      const csv = [headers.join(','), ...rows].join('\n');
      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="my-captures-${new Date().toISOString().split('T')[0]}.csv"`,
        },
      });
    }

    // Paginated JSON
    const total = await Candidate.countDocuments(query);
    const candidates = await Candidate.find(query)
      .select('name email mobile currentEmployer currentDesignation totalExperience currentCtc currentLocation sourcePlatform skills createdAt')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    // Daily summary for the date range
    const dailySummary = await Candidate.aggregate([
      { $match: query },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: -1 } },
    ]);

    return NextResponse.json({
      success: true,
      data: {
        candidates,
        total,
        page,
        totalPages: Math.ceil(total / limit),
        dailySummary,
      },
    });
  } catch (err) {
    console.error('My captures error:', err);
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
