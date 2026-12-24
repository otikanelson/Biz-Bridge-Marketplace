// A chat message between the customer and the artisan of one service request.
// The thread stays the same when the request becomes a booking.
import mongoose from 'mongoose';

const MessageSchema = new mongoose.Schema(
  {
    request: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceRequest', required: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, required: [true, 'Write a message'], trim: true, maxlength: 1000 },
    readAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
MessageSchema.index({ request: 1, createdAt: 1 });
MessageSchema.index({ recipient: 1, readAt: 1 });
MessageSchema.index({ sender: 1 });

export default mongoose.models.Message || mongoose.model('Message', MessageSchema);
