import mongoose from 'mongoose';

const EmailMessageSchema = new mongoose.Schema(
  {
    to: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    subject: {
      type: String,
      required: true,
    },
    text: {
      type: String,
      required: true,
    },
    html: {
      type: String,
    },
    purpose: {
      type: String,
      enum: ['verify_email', 'reset_password'],
      default: 'verify_email',
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
      index: { expireAfterSeconds: 86400 }, // Auto-delete after 24 hours
    },
  },
  {
    timestamps: false,
  }
);

// Compound index for fast queries by user and email
EmailMessageSchema.index({ user: 1, to: 1 });

export default mongoose.model('EmailMessage', EmailMessageSchema);
