import mongoose, { Schema, models, model } from 'mongoose';

const ImportEventSchema = new Schema({
  candidateId: { type: Schema.Types.ObjectId, ref: 'Candidate', required: true, index: true },
  sourcePlatform: { type: String, required: true, index: true },
  sourceUrl: { type: String },
  capturedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  capturedAt: { type: Date, default: Date.now, index: true },
  rawCapturedData: { type: String },
  parsedData: { type: Schema.Types.Mixed },
  captureMethod: {
    type: String,
    enum: ['extension', 'manual', 'api'],
    required: true,
  },
  dedupeResult: {
    type: String,
    enum: ['new', 'exact_duplicate', 'possible_duplicate'],
    default: 'new',
  },
  dedupeMatchedId: { type: Schema.Types.ObjectId, ref: 'Candidate' },
  dedupeMatchedField: { type: String },
});

export const ImportEvent = models.ImportEvent || model('ImportEvent', ImportEventSchema);
export default ImportEvent;
