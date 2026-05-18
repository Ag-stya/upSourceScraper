import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { readFile } from 'fs/promises';
import connectDB from '@/lib/db';
import { authOptions } from '@/lib/auth';
import Resume from '@/models/Resume';

// GET /api/resumes/[id] — download resume
export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    await connectDB();
    const resume = await Resume.findById(params.id).lean() as any;
    if (!resume) {
      return NextResponse.json({ success: false, error: 'Resume not found' }, { status: 404 });
    }

    const fileBuffer = await readFile(resume.filePath);
    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': resume.mimeType,
        'Content-Disposition': `attachment; filename="${resume.fileName}"`,
      },
    });
  } catch (err) {
    console.error('Resume download error:', err);
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
