import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import connectDB from '@/lib/db';
import Candidate from '@/models/Candidate';
import Resume from '@/models/Resume';
import ImportEvent from '@/models/ImportEvent';
import { checkDuplicate } from '@/lib/dedupe';
import { logActivity } from '@/lib/activity';
import { getAuthUser } from '@/lib/auth-helper';
import { hashBuffer } from '@/lib/hash';

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) return NextResponse.json({ success: false, error: 'Not authenticated. Please login to UpSource.' }, { status: 401 });

    await connectDB();
    const payload = await req.json();
    if (!payload.name && !payload.email && !payload.mobile)
      return NextResponse.json({ success: false, error: 'No candidate details found.' }, { status: 400 });

    const dedupeResult = await checkDuplicate(payload);
    if (dedupeResult.isDuplicate && dedupeResult.confidence === 'exact') {
      await ImportEvent.create({ candidateId: dedupeResult.existingCandidate!._id, sourcePlatform: payload.sourcePlatform || 'naukri', sourceUrl: payload.sourceUrl, capturedBy: user.id, capturedAt: new Date(), captureMethod: 'extension', dedupeResult: 'exact_duplicate', dedupeMatchedId: dedupeResult.existingCandidate!._id, dedupeMatchedField: dedupeResult.matchType });
      return NextResponse.json({ success: false, error: `Candidate already exists (matched by ${dedupeResult.matchType})`, data: { duplicate: true, existingCandidate: dedupeResult.existingCandidate, newData: payload, matchType: dedupeResult.matchType } }, { status: 409 });
    }

    let skills: string[] = [];
    if (payload.skills) skills = Array.isArray(payload.skills) ? payload.skills : payload.skills.split(',').map((s: string) => s.trim()).filter(Boolean);

    const candidate = await Candidate.create({
      name: payload.name || 'Unknown', email: payload.email, mobile: payload.mobile,
      currentLocation: payload.currentLocation, currentEmployer: payload.currentEmployer,
      currentDesignation: payload.currentDesignation, currentCtc: payload.currentCtc,
      expectedCtc: payload.expectedCtc, totalExperience: payload.totalExperience,
      highestDegree: payload.highestDegree, gender: payload.gender || 'not_specified',
      noticePeriod: payload.noticePeriod, skills,
      source: payload.sourcePlatform || 'naukri', sourcePlatform: payload.sourcePlatform || 'naukri',
      sourceUrl: payload.sourceUrl, status: 'new',
      rawCapturedText: payload.rawCapturedText, parsedJson: payload.parsedJson || {},
      profileSummary: payload.profileSummary,
      workExperience: payload.workExperience || [],
      itSkills: payload.itSkills || [],
      languages: payload.languages || [],
      personalDetails: payload.personalDetails || {},
      desiredJobDetails: payload.desiredJobDetails || {},
      educationHistory: payload.educationHistory || [],
      experienceCapturedAt: payload.experienceCapturedAt ? new Date(payload.experienceCapturedAt) : new Date(),
      preferredLocations: payload.preferredLocations || [],
      duplicateStatus: dedupeResult.isDuplicate ? 'possible_duplicate' : 'unique',
      createdBy: user.id, updatedBy: user.id,
    });

    // Save CV if downloaded
    if (payload.cvData?.base64) {
      try {
        const base64Data = payload.cvData.base64.split(',')[1] || payload.cvData.base64;
        const buffer = Buffer.from(base64Data, 'base64');
        const ext = payload.cvData.mimeType?.includes('pdf') ? '.pdf' : '.doc';
        const fileName = `${candidate.name.replace(/\s+/g, '_')}_CV${ext}`;
        const uploadDir = path.resolve(process.env.UPLOAD_DIR || './uploads', 'resumes');
        await mkdir(uploadDir, { recursive: true });
        const filePath = path.join(uploadDir, `${candidate._id}-${Date.now()}${ext}`);
        await writeFile(filePath, buffer);
        const resumeHash = hashBuffer(buffer);
        await Resume.create({ candidateId: candidate._id, fileName, filePath, mimeType: payload.cvData.mimeType || 'application/pdf', fileSize: buffer.length, resumeHash, uploadedBy: user.id, source: 'naukri-auto' });
      } catch (cvErr) { console.error('CV save error:', cvErr); }
    }

    await ImportEvent.create({ candidateId: candidate._id, sourcePlatform: payload.sourcePlatform || 'naukri', sourceUrl: payload.sourceUrl, capturedBy: user.id, capturedAt: new Date(), rawCapturedData: payload.rawCapturedText, captureMethod: 'extension', dedupeResult: dedupeResult.isDuplicate ? 'possible_duplicate' : 'new' });
    await logActivity({ userId: user.id, userName: user.name, action: 'candidate_captured', entityType: 'candidate', entityId: candidate._id.toString(), metadata: { name: candidate.name, source: candidate.sourcePlatform, method: 'extension', hasCV: !!payload.cvData } });

    return NextResponse.json({ success: true, message: `Saved${payload.cvData ? ' with CV' : ''}!`, data: { _id: candidate._id, name: candidate.name, email: candidate.email, duplicate: false, possibleDuplicate: dedupeResult.isDuplicate, hasCV: !!payload.cvData } }, { status: 201 });
  } catch (err: any) { console.error('Capture error:', err); return NextResponse.json({ success: false, error: 'Server error.' }, { status: 500 }); }
}
