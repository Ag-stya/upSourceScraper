import mongoose, { Schema, models, model } from 'mongoose';

const CandidateSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, index: true },
    email: { type: String, lowercase: true, trim: true, sparse: true, index: true },
    mobile: { type: String, trim: true, sparse: true, index: true },
    currentLocation: { type: String, trim: true, index: true },
    preferredLocations: [{ type: String, trim: true }],
    currentEmployer: { type: String, trim: true, index: true },
    currentDesignation: { type: String, trim: true, index: true },
    currentCtc: { type: String, trim: true },
    expectedCtc: { type: String, trim: true },
    totalExperience: { type: String, trim: true },
    totalRelevantExperience: { type: String, trim: true },
    highestDegree: { type: String, trim: true },
    profileSummary: { type: String },
    educationHistory: [{
      degree: String,
      institute: String,
      year: String,
      specialization: String,
    }],
    gender: {
      type: String,
      enum: ['male', 'female', 'other', 'not_specified'],
      default: 'not_specified',
    },
    noticePeriod: { type: String, trim: true },
    skills: { type: [String], default: [], index: true },
    industryArea: { type: String, trim: true },
    functionalArea: { type: String, trim: true },
    source: { type: String, trim: true, index: true },
    sourcePlatform: { type: String, trim: true, index: true },
    sourceUrl: { type: String, trim: true, index: true },
    status: {
      type: String,
      enum: ['new', 'contacted', 'screening', 'shortlisted', 'rejected', 'hired', 'on_hold'],
      default: 'new',
      index: true,
    },
    comments: { type: String },
    duplicateStatus: {
      type: String,
      enum: ['unique', 'duplicate', 'possible_duplicate'],
      default: 'unique',
    },
    rawCapturedText: { type: String },
    parsedJson: { type: Schema.Types.Mixed },
    lastRefreshedAt: { type: Date },
    lastRefreshedFrom: { type: String },
    workExperience: [{
      title: String,
      company: String,
      duration: String,
      period: String,
      description: [String],
      isCurrent: Boolean,
    }],
    itSkills: [{
      skill: String,
      version: String,
      lastUsed: String,
      experience: String,
    }],
    languages: [{
      language: String,
      proficiency: String,
      canRead: Boolean,
      canWrite: Boolean,
      canSpeak: Boolean,
      raw: String,
    }],
    personalDetails: { type: Schema.Types.Mixed },
    desiredJobDetails: { type: Schema.Types.Mixed },
    experienceCapturedAt: { type: Date },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

// Text index for full-text search
CandidateSchema.index({
  name: 'text',
  email: 'text',
  skills: 'text',
  currentEmployer: 'text',
  currentDesignation: 'text',
  currentLocation: 'text',
  comments: 'text',
});

// Compound indexes for dedupe
CandidateSchema.index({ name: 1, currentEmployer: 1 });
CandidateSchema.index({ name: 1, currentLocation: 1 });

export const Candidate = models.Candidate || model('Candidate', CandidateSchema);
export default Candidate;
