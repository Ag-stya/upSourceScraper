import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import connectDB from '@/lib/db';
import { authOptions } from '@/lib/auth';
import Candidate from '@/models/Candidate';
import Resume from '@/models/Resume';
import ImportEvent from '@/models/ImportEvent';
import ActivityLog from '@/models/ActivityLog';
import { logActivity } from '@/lib/activity';

// GET /api/candidates/[id]
export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    await connectDB();
    const candidate = await Candidate.findById(params.id)
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email')
      .lean();

    if (!candidate) {
      return NextResponse.json({ success: false, error: 'Candidate not found' }, { status: 404 });
    }

    const [resumes, importEvents, activityLogs] = await Promise.all([
      Resume.find({ candidateId: params.id }).populate('uploadedBy', 'name').sort({ createdAt: -1 }).lean(),
      ImportEvent.find({ candidateId: params.id }).populate('capturedBy', 'name').sort({ capturedAt: -1 }).lean(),
      ActivityLog.find({ entityType: 'candidate', entityId: params.id }).sort({ createdAt: -1 }).limit(20).lean(),
    ]);

    return NextResponse.json({
      success: true,
      data: { ...candidate, resumes, importEvents, activityLogs },
    });
  } catch (err) {
    console.error('Candidate GET error:', err);
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

// PUT /api/candidates/[id]
export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    await connectDB();
    const body = await req.json();
    const userId = (session.user as any).id;

    // Process arrays
    if (body.skills && typeof body.skills === 'string') {
      body.skills = body.skills.split(',').map((s: string) => s.trim()).filter(Boolean);
    }
    if (body.preferredLocations && typeof body.preferredLocations === 'string') {
      body.preferredLocations = body.preferredLocations.split(',').map((s: string) => s.trim()).filter(Boolean);
    }

    const candidate = await Candidate.findByIdAndUpdate(
      params.id,
      { ...body, updatedBy: userId },
      { new: true, runValidators: true }
    ).lean();

    if (!candidate) {
      return NextResponse.json({ success: false, error: 'Candidate not found' }, { status: 404 });
    }

    await logActivity({
      userId,
      userName: session.user?.name || '',
      action: 'candidate_updated',
      entityType: 'candidate',
      entityId: params.id,
      metadata: { updatedFields: Object.keys(body) },
    });

    return NextResponse.json({ success: true, data: candidate });
  } catch (err) {
    console.error('Candidate PUT error:', err);
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

// DELETE /api/candidates/[id] — admin only
export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any).role !== 'admin') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();
    const candidate = await Candidate.findByIdAndDelete(params.id);
    if (!candidate) {
      return NextResponse.json({ success: false, error: 'Candidate not found' }, { status: 404 });
    }

    // Clean up related data
    await Promise.all([
      Resume.deleteMany({ candidateId: params.id }),
      ImportEvent.deleteMany({ candidateId: params.id }),
    ]);

    await logActivity({
      userId: (session.user as any).id,
      userName: session.user?.name || '',
      action: 'candidate_deleted',
      entityType: 'candidate',
      entityId: params.id,
      metadata: { name: candidate.name },
    });

    return NextResponse.json({ success: true, message: 'Candidate deleted' });
  } catch (err) {
    console.error('Candidate DELETE error:', err);
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
