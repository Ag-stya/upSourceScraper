import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import connectDB from '@/lib/db';
import { authOptions } from '@/lib/auth';
import Candidate from '@/models/Candidate';
import { logActivity } from '@/lib/activity';

// GET /api/candidates/export — export candidates as CSV
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    await connectDB();
    const url = new URL(req.url);

    // Build filter (same as search)
    const filter: any = {};
    const keyword = url.searchParams.get('keyword');
    if (keyword) {
      filter.$or = [
        { name: { $regex: keyword, $options: 'i' } },
        { email: { $regex: keyword, $options: 'i' } },
        { skills: { $regex: keyword, $options: 'i' } },
        { currentEmployer: { $regex: keyword, $options: 'i' } },
      ];
    }

    const status = url.searchParams.get('status');
    if (status) filter.status = status;

    const source = url.searchParams.get('source');
    if (source) filter.sourcePlatform = { $regex: source, $options: 'i' };

    const location = url.searchParams.get('location');
    if (location) filter.currentLocation = { $regex: location, $options: 'i' };

    const createdFrom = url.searchParams.get('createdFrom');
    const createdTo = url.searchParams.get('createdTo');
    if (createdFrom || createdTo) {
      filter.createdAt = {};
      if (createdFrom) filter.createdAt.$gte = new Date(createdFrom);
      if (createdTo) filter.createdAt.$lte = new Date(createdTo + 'T23:59:59.999Z');
    }

    // Selected IDs
    const ids = url.searchParams.get('ids');
    if (ids) {
      filter._id = { $in: ids.split(',') };
    }

    const candidates = await Candidate.find(filter)
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 })
      .lean();

    // Build CSV
    const headers = [
      'Name', 'Email', 'Mobile', 'Location', 'Designation', 'Employer',
      'Experience', 'Current CTC', 'Expected CTC', 'Notice Period',
      'Skills', 'Degree', 'Gender', 'Work Experience', 'IT Skills', 'Languages',
      'Personal Details', 'Desired Job Details', 'Source', 'Status', 'Created By', 'Created At',
    ];

    const rows = candidates.map((c: any) => [
      c.name || '',
      c.email || '',
      c.mobile || '',
      c.currentLocation || '',
      c.currentDesignation || '',
      c.currentEmployer || '',
      c.totalExperience || '',
      c.currentCtc || '',
      c.expectedCtc || '',
      c.noticePeriod || '',
      (c.skills || []).join('; '),
      c.highestDegree || '',
      c.gender || '',
      (c.workExperience || []).map((w: any) => [w.title, w.company, w.period || w.duration].filter(Boolean).join(' - ')).join('; '),
      (c.itSkills || []).map((s: any) => [s.skill, s.version, s.lastUsed, s.experience].filter(Boolean).join(' - ')).join('; '),
      (c.languages || []).map((l: any) => [l.language, l.proficiency].filter(Boolean).join(' - ')).join('; '),
      c.personalDetails ? JSON.stringify(c.personalDetails) : '',
      c.desiredJobDetails ? JSON.stringify(c.desiredJobDetails) : '',
      c.sourcePlatform || c.source || '',
      c.status || '',
      c.createdBy?.name || '',
      c.createdAt ? new Date(c.createdAt).toLocaleDateString() : '',
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map((row: string[]) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
      ),
    ].join('\n');

    await logActivity({
      userId: (session.user as any).id,
      userName: session.user?.name || '',
      action: 'export_performed',
      entityType: 'system',
      metadata: { count: candidates.length, filters: Object.keys(filter) },
    });

    return new NextResponse(csvContent, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="upsource-candidates-${Date.now()}.csv"`,
      },
    });
  } catch (err) {
    console.error('Export error:', err);
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
