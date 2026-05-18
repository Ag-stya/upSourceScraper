import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Candidate from '@/models/Candidate';
import ImportEvent from '@/models/ImportEvent';
import { logActivity } from '@/lib/activity';
import { getAuthUser } from '@/lib/auth-helper';

// POST /api/candidates/refresh — update existing candidate with fresh Naukri data
export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });

    const { candidateId, newData } = await req.json();
    if (!candidateId || !newData) {
      return NextResponse.json({ success: false, error: 'Missing candidateId or newData' }, { status: 400 });
    }

    await connectDB();
    const existing = await Candidate.findById(candidateId);
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Candidate not found' }, { status: 404 });
    }

    // Build update object — only update fields that have new non-empty values
    const updates: any = {};
    const changedFields: string[] = [];
    const fieldMap: Record<string, string> = {
      name: 'name', email: 'email', mobile: 'mobile',
      currentDesignation: 'currentDesignation', currentEmployer: 'currentEmployer',
      currentCtc: 'currentCtc', expectedCtc: 'expectedCtc',
      totalExperience: 'totalExperience', currentLocation: 'currentLocation',
      highestDegree: 'highestDegree', noticePeriod: 'noticePeriod',
      gender: 'gender', sourceUrl: 'sourceUrl', profileSummary: 'profileSummary',
    };

    for (const [newKey, dbKey] of Object.entries(fieldMap)) {
      const newVal = newData[newKey];
      const oldVal = (existing as any)[dbKey];
      if (newVal && newVal !== '' && newVal !== '—' && newVal !== oldVal) {
        updates[dbKey] = newVal;
        changedFields.push(dbKey);
      }
    }

    // Skills: merge (add new skills, keep existing)
    if (newData.skills && Array.isArray(newData.skills) && newData.skills.length > 0) {
      const existingSkills = new Set((existing.skills || []).map((s: string) => s.toLowerCase()));
      const mergedSkills = [...(existing.skills || [])];
      for (const skill of newData.skills) {
        if (!existingSkills.has(skill.toLowerCase())) {
          mergedSkills.push(skill);
          existingSkills.add(skill.toLowerCase());
        }
      }
      if (mergedSkills.length > (existing.skills || []).length) {
        updates.skills = mergedSkills;
        changedFields.push('skills');
      }
    }

    // Preferred locations: merge
    if (newData.preferredLocations && Array.isArray(newData.preferredLocations)) {
      const existingLocs = new Set((existing.preferredLocations || []).map((l: string) => l.toLowerCase()));
      const merged = [...(existing.preferredLocations || [])];
      for (const loc of newData.preferredLocations) {
        if (!existingLocs.has(loc.toLowerCase())) {
          merged.push(loc);
        }
      }
      if (merged.length > (existing.preferredLocations || []).length) {
        updates.preferredLocations = merged;
      }
    }

    // Structured Naukri sections: replace with latest extracted source-of-truth data
    const replaceIfMeaningful = (key: string) => {
      const val = newData[key];
      const hasValue = Array.isArray(val) ? val.length > 0 : val && Object.keys(val).length > 0;
      if (!hasValue) return;
      const oldJson = JSON.stringify((existing as any)[key] || (Array.isArray(val) ? [] : {}));
      const newJson = JSON.stringify(val);
      if (oldJson !== newJson) {
        updates[key] = val;
        changedFields.push(key);
      }
    };

    ['workExperience', 'itSkills', 'languages', 'personalDetails', 'desiredJobDetails', 'educationHistory', 'parsedJson'].forEach(replaceIfMeaningful);

    if (changedFields.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No changes detected — profile is already up to date',
        data: { updated: false, candidateId },
      });
    }

    // Apply updates
    updates.updatedBy = user.id;
    updates.lastRefreshedAt = new Date();
    updates.lastRefreshedFrom = newData.sourceUrl || 'naukri';

    await Candidate.findByIdAndUpdate(candidateId, updates);

    // Log import event
    await ImportEvent.create({
      candidateId,
      sourcePlatform: newData.sourcePlatform || 'naukri',
      sourceUrl: newData.sourceUrl,
      capturedBy: user.id,
      capturedAt: new Date(),
      rawCapturedData: newData.rawCapturedText,
      captureMethod: 'extension',
      dedupeResult: 'exact_duplicate',
      dedupeMatchedId: candidateId,
      dedupeMatchedField: 'refresh',
    });

    await logActivity({
      userId: user.id,
      userName: user.name,
      action: 'candidate_updated',
      entityType: 'candidate',
      entityId: candidateId,
      metadata: { changedFields, source: 'naukri_refresh', refreshedBy: user.name },
    });

    return NextResponse.json({
      success: true,
      message: `Updated ${changedFields.length} field(s): ${changedFields.join(', ')}`,
      data: { updated: true, candidateId, changedFields },
    });
  } catch (err: any) {
    console.error('Refresh error:', err);
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
