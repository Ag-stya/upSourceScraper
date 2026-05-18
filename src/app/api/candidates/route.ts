import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import connectDB from '@/lib/db';
import { authOptions } from '@/lib/auth';
import Candidate from '@/models/Candidate';
import { checkDuplicate } from '@/lib/dedupe';
import { logActivity } from '@/lib/activity';
import ImportEvent from '@/models/ImportEvent';

// GET /api/candidates — search + list
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    const url = new URL(req.url);
    const page = parseInt(url.searchParams.get('page') || '1');
    const limit = Math.min(parseInt(url.searchParams.get('limit') || '20'), 100);
    const sortBy = url.searchParams.get('sortBy') || 'createdAt';
    const sortOrder = url.searchParams.get('sortOrder') === 'asc' ? 1 : -1;
    const keyword = url.searchParams.get('keyword') || '';

    // Build filter
    const filter: any = {};

    // Text search
    if (keyword) {
      filter.$or = [
        { name: { $regex: keyword, $options: 'i' } },
        { email: { $regex: keyword, $options: 'i' } },
        { mobile: { $regex: keyword, $options: 'i' } },
        { currentEmployer: { $regex: keyword, $options: 'i' } },
        { currentDesignation: { $regex: keyword, $options: 'i' } },
        { currentLocation: { $regex: keyword, $options: 'i' } },
        { skills: { $regex: keyword, $options: 'i' } },
        { profileSummary: { $regex: keyword, $options: 'i' } },
        { 'workExperience.title': { $regex: keyword, $options: 'i' } },
        { 'workExperience.company': { $regex: keyword, $options: 'i' } },
        { 'itSkills.skill': { $regex: keyword, $options: 'i' } },
        { comments: { $regex: keyword, $options: 'i' } },
      ];
    }

    // Individual filters
    const filterMap: Record<string, string> = {
      name: 'name',
      email: 'email',
      mobile: 'mobile',
      currentLocation: 'currentLocation',
      currentEmployer: 'currentEmployer',
      currentDesignation: 'currentDesignation',
      noticePeriod: 'noticePeriod',
      source: 'source',
      sourcePlatform: 'sourcePlatform',
      industryArea: 'industryArea',
      functionalArea: 'functionalArea',
      status: 'status',
      createdBy: 'createdBy',
    };

    for (const [param, field] of Object.entries(filterMap)) {
      const val = url.searchParams.get(param);
      if (val) {
        if (param === 'status' || param === 'createdBy') {
          filter[field] = val;
        } else {
          filter[field] = { $regex: val, $options: 'i' };
        }
      }
    }

    // Skills filter
    const skills = url.searchParams.get('skills');
    if (skills) {
      const skillArray = skills.split(',').map((s) => s.trim());
      filter.skills = { $in: skillArray.map((s) => new RegExp(s, 'i')) };
    }

    // Experience range
    const expMin = url.searchParams.get('experienceMin');
    const expMax = url.searchParams.get('experienceMax');
    if (expMin || expMax) {
      // Experience is stored as string, so we do a workaround
      // For proper range filtering, we'd need numeric field
      if (expMin) {
        filter.totalExperience = { ...filter.totalExperience, $gte: expMin };
      }
    }

    // Date range
    const createdFrom = url.searchParams.get('createdFrom');
    const createdTo = url.searchParams.get('createdTo');
    if (createdFrom || createdTo) {
      filter.createdAt = {};
      if (createdFrom) filter.createdAt.$gte = new Date(createdFrom);
      if (createdTo) filter.createdAt.$lte = new Date(createdTo + 'T23:59:59.999Z');
    }

    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      Candidate.find(filter)
        .populate('createdBy', 'name email')
        .sort({ [sortBy]: sortOrder })
        .skip(skip)
        .limit(limit)
        .lean(),
      Candidate.countDocuments(filter),
    ]);

    return NextResponse.json({
      success: true,
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err: any) {
    console.error('Candidates GET error:', err);
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

// POST /api/candidates — create (manual add)
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();
    const body = await req.json();
    const userId = (session.user as any).id;

    if (!body.name) {
      return NextResponse.json(
        { success: false, error: 'Candidate name is required' },
        { status: 400 }
      );
    }

    // Dedupe check
    const dedupeResult = await checkDuplicate(body);
    if (dedupeResult.isDuplicate && dedupeResult.confidence === 'exact') {
      return NextResponse.json({
        success: false,
        error: `Duplicate candidate found (matched by ${dedupeResult.matchType})`,
        data: { duplicate: true, existingCandidate: dedupeResult.existingCandidate },
      }, { status: 409 });
    }

    // Process skills
    if (body.skills && typeof body.skills === 'string') {
      body.skills = body.skills.split(',').map((s: string) => s.trim()).filter(Boolean);
    }
    if (body.preferredLocations && typeof body.preferredLocations === 'string') {
      body.preferredLocations = body.preferredLocations.split(',').map((s: string) => s.trim()).filter(Boolean);
    }

    const candidate = await Candidate.create({
      ...body,
      createdBy: userId,
      updatedBy: userId,
      duplicateStatus: dedupeResult.isDuplicate ? 'possible_duplicate' : 'unique',
    });

    // Import event
    await ImportEvent.create({
      candidateId: candidate._id,
      sourcePlatform: body.sourcePlatform || body.source || 'manual',
      sourceUrl: body.sourceUrl,
      capturedBy: userId,
      capturedAt: new Date(),
      captureMethod: 'manual',
      dedupeResult: dedupeResult.isDuplicate ? 'possible_duplicate' : 'new',
      dedupeMatchedId: dedupeResult.existingCandidate?._id,
      dedupeMatchedField: dedupeResult.matchType,
    });

    await logActivity({
      userId,
      userName: session.user?.name || '',
      action: 'candidate_created',
      entityType: 'candidate',
      entityId: candidate._id.toString(),
      metadata: { name: body.name, method: 'manual' },
    });

    return NextResponse.json({ success: true, data: candidate }, { status: 201 });
  } catch (err: any) {
    console.error('Candidates POST error:', err);
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
