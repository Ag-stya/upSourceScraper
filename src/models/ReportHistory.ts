import { Schema, models, model } from 'mongoose';

const ReportHistorySchema = new Schema({
  reportType: { type: String, required: true },
  status: { type: String, enum: ['success', 'failed', 'partial'], default: 'success' },
  recipientCount: { type: Number, default: 0 },
  triggeredBy: { type: String, default: 'scheduler' },
  error: { type: String },
  sentAt: { type: Date, default: Date.now },
}, { timestamps: true });

export default models.ReportHistory || model('ReportHistory', ReportHistorySchema);
