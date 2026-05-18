import Candidate from '@/models/Candidate';
import Resume from '@/models/Resume';
import type { DedupeResult, CapturePayload } from '@/types';

/** Normalize phone: strip spaces, dashes, +91 prefix */
function normalizePhone(phone: string): string {
  let p = phone.replace(/[\s\-\(\)\.]/g, '');
  if (p.startsWith('+91')) p = p.slice(3);
  if (p.startsWith('91') && p.length === 12) p = p.slice(2);
  if (p.startsWith('0')) p = p.slice(1);
  return p;
}

/** Normalize email: lowercase, trim, handle gmail dots */
function normalizeEmail(email: string): string {
  return email.toLowerCase().trim();
}

export async function checkDuplicate(
  payload: CapturePayload,
  resumeHash?: string
): Promise<DedupeResult> {
  // 1. Exact: email
  if (payload.email) {
    const email = normalizeEmail(payload.email);
    const match = await Candidate.findOne({ email }).lean();
    if (match) {
      return {
        isDuplicate: true,
        matchType: 'email',
        existingCandidate: match as any,
        confidence: 'exact',
      };
    }
  }

  // 2. Exact: mobile
  if (payload.mobile) {
    const mobile = normalizePhone(payload.mobile);
    // Check both raw and normalized
    const match = await Candidate.findOne({
      $or: [
        { mobile: payload.mobile },
        { mobile },
        { mobile: new RegExp(mobile.slice(-10) + '$') },
      ],
    }).lean();
    if (match) {
      return {
        isDuplicate: true,
        matchType: 'mobile',
        existingCandidate: match as any,
        confidence: 'exact',
      };
    }
  }

  // 3. Exact: resume hash
  if (resumeHash) {
    const resumeMatch = await Resume.findOne({ resumeHash }).lean();
    if (resumeMatch) {
      const candidate = await Candidate.findById(resumeMatch.candidateId).lean();
      if (candidate) {
        return {
          isDuplicate: true,
          matchType: 'resume_hash',
          existingCandidate: candidate as any,
          confidence: 'exact',
        };
      }
    }
  }

  // 4. Exact: source URL
  if (payload.sourceUrl) {
    const match = await Candidate.findOne({ sourceUrl: payload.sourceUrl }).lean();
    if (match) {
      return {
        isDuplicate: true,
        matchType: 'source_url',
        existingCandidate: match as any,
        confidence: 'exact',
      };
    }
  }

  // 5. Possible: same name + same employer
  if (payload.name && payload.currentEmployer) {
    const match = await Candidate.findOne({
      name: { $regex: new RegExp(`^${escapeRegex(payload.name)}$`, 'i') },
      currentEmployer: { $regex: new RegExp(`^${escapeRegex(payload.currentEmployer)}$`, 'i') },
    }).lean();
    if (match) {
      return {
        isDuplicate: true,
        matchType: 'name_employer',
        existingCandidate: match as any,
        confidence: 'possible',
      };
    }
  }

  // 6. Possible: same name + same location
  if (payload.name && payload.currentLocation) {
    const match = await Candidate.findOne({
      name: { $regex: new RegExp(`^${escapeRegex(payload.name)}$`, 'i') },
      currentLocation: { $regex: new RegExp(`^${escapeRegex(payload.currentLocation)}$`, 'i') },
    }).lean();
    if (match) {
      return {
        isDuplicate: true,
        matchType: 'name_location',
        existingCandidate: match as any,
        confidence: 'possible',
      };
    }
  }

  return { isDuplicate: false, confidence: 'none' };
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export { normalizePhone, normalizeEmail };
