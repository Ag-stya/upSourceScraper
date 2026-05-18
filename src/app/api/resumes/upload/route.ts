import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import connectDB from '@/lib/db';
import { authOptions } from '@/lib/auth';
import Resume from '@/models/Resume';
import { hashBuffer } from '@/lib/hash';
import { logActivity } from '@/lib/activity';

const UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads';
const MAX_FILE_SIZE = (parseInt(process.env.MAX_FILE_SIZE_MB || '10')) * 1024 * 1024;
const ALLOWED_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

// POST /api/resumes/upload
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const formData = await req.formData();
    const file = formData.get('file') as File;
    const candidateId = formData.get('candidateId') as string;

    if (!file) {
      return NextResponse.json({ success: false, error: 'No file uploaded' }, { status: 400 });
    }
    if (!candidateId) {
      return NextResponse.json({ success: false, error: 'Candidate ID is required' }, { status: 400 });
    }

    // Validate type
    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { success: false, error: 'Only PDF, DOC, and DOCX files are allowed' },
        { status: 400 }
      );
    }

    // Validate size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { success: false, error: `File size must be under ${process.env.MAX_FILE_SIZE_MB || '10'}MB` },
        { status: 400 }
      );
    }

    await connectDB();

    const buffer = Buffer.from(await file.arrayBuffer());
    const resumeHash = hashBuffer(buffer);

    // Check for duplicate resume
    const existingResume = await Resume.findOne({ resumeHash });
    if (existingResume) {
      return NextResponse.json({
        success: false,
        error: 'This exact resume file already exists in the system',
        data: { duplicateResumeId: existingResume._id, candidateId: existingResume.candidateId },
      }, { status: 409 });
    }

    // Save file
    const ext = path.extname(file.name);
    const fileName = `${candidateId}-${Date.now()}${ext}`;
    const uploadDir = path.resolve(UPLOAD_DIR, 'resumes');
    await mkdir(uploadDir, { recursive: true });
    const filePath = path.join(uploadDir, fileName);
    await writeFile(filePath, buffer);

    const userId = (session.user as any).id;
    const resume = await Resume.create({
      candidateId,
      fileName: file.name,
      filePath,
      mimeType: file.type,
      fileSize: file.size,
      resumeHash,
      uploadedBy: userId,
    });

    await logActivity({
      userId,
      userName: session.user?.name || '',
      action: 'resume_uploaded',
      entityType: 'resume',
      entityId: resume._id.toString(),
      metadata: { candidateId, fileName: file.name },
    });

    return NextResponse.json({
      success: true,
      message: 'Resume uploaded successfully',
      data: { _id: resume._id, fileName: resume.fileName, resumeHash },
    });
  } catch (err) {
    console.error('Resume upload error:', err);
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
