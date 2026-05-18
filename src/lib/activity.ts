import ActivityLog from '@/models/ActivityLog';
import type { ActivityAction } from '@/types';

export async function logActivity(params: {
  userId: string;
  userName?: string;
  action: ActivityAction;
  entityType: 'candidate' | 'resume' | 'user' | 'system';
  entityId?: string;
  metadata?: Record<string, any>;
}) {
  try {
    await ActivityLog.create(params);
  } catch (err) {
    console.error('Failed to log activity:', err);
  }
}
