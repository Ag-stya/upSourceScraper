import mongoose, { Schema, models, model } from 'mongoose';

const ResumeSchema = new Schema(
  {
    candidateId: { type: Schema.Types.ObjectId, ref: 'Candidate', required: true, index: true },
    fileName: { type: String, required: true },
    filePath: { type: String, required: true },
    mimeType: { type: String, required: true },
    fileSize: { type: Number, required: true },
    resumeText: { type: String },
    resumeHash: { type: String, index: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    source: { type: String },
  },
  { timestamps: true }
);

ResumeSchema.index({ resumeHash: 1 }, { sparse: true });

export const Resume = models.Resume || model('Resume', ResumeSchema);
export default Resume;
