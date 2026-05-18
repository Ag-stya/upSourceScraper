import mongoose, { Schema, models, model } from 'mongoose';

const ActivityLogSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  userName: { type: String },
  action: {
    type: String,
    enum: [
      'candidate_created', 'candidate_updated', 'candidate_deleted',
      'candidate_captured', 'resume_uploaded', 'resume_deleted',
      'duplicate_merged', 'duplicate_ignored',
      'user_login', 'user_created', 'user_updated',
      'export_performed', 'search_performed',
    ],
    required: true,
    index: true,
  },
  entityType: {
    type: String,
    enum: ['candidate', 'resume', 'user', 'system'],
    required: true,
  },
  entityId: { type: Schema.Types.ObjectId },
  metadata: { type: Schema.Types.Mixed },
  createdAt: { type: Date, default: Date.now, index: true },
});

// TTL index: auto-delete logs older than 1 year
ActivityLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 365 * 24 * 60 * 60 });

export const ActivityLog = models.ActivityLog || model('ActivityLog', ActivityLogSchema);
export default ActivityLog;
