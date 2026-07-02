import { Schema, models, model } from 'mongoose';

const ReportSubscriptionSchema = new Schema({
  email: { type: String, required: true, lowercase: true, trim: true },
  reportType: { type: String, enum: ['daily', 'weekly', 'monthly', 'individual_daily', 'director_weekly', 'director_monthly'], required: true },
  isActive: { type: Boolean, default: true },
  addedBy: { type: Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

ReportSubscriptionSchema.index({ email: 1, reportType: 1 }, { unique: true });

export default models.ReportSubscription || model('ReportSubscription', ReportSubscriptionSchema);
