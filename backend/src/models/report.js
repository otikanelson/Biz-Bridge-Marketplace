// A user's report about a listing, an account or a chat. Both app stores require apps with
// user content to offer this. Reports are only stored; read them in the database.
import mongoose from 'mongoose';

export const REPORT_REASONS = ['spam', 'misleading', 'offensive', 'scam', 'impersonation', 'other'];
export const REPORT_TARGETS = ['service', 'user', 'conversation'];

const ReportSchema = new mongoose.Schema(
  {
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    targetType: { type: String, enum: REPORT_TARGETS, required: true },
    targetId: { type: mongoose.Schema.Types.ObjectId, required: true },
    reason: { type: String, enum: REPORT_REASONS, required: true },
    details: { type: String, trim: true, maxlength: 500, default: '' },
    status: { type: String, enum: ['open', 'reviewed'], default: 'open', index: true },
  },
  { timestamps: true }
);
ReportSchema.index({ reporter: 1, targetType: 1, targetId: 1 }, { unique: true });

export default mongoose.models.Report || mongoose.model('Report', ReportSchema);
