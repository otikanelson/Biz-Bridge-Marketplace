// An in-app notification. The same event is also sent as a push message when the user
// has registered a phone (see services/notifications.js).
import mongoose from 'mongoose';

export const NOTIFICATION_TYPES = [
  'request_new',
  'request_declined',
  'request_cancelled',
  'booking_accepted',
  'booking_confirmed',
  'booking_completed',
  'booking_cancelled',
  'review_new',
];

const NotificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    title: { type: String, required: true, maxlength: 120 },
    body: { type: String, default: '', maxlength: 300 },
    // What to open when it is tapped
    data: {
      requestId: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceRequest' },
      bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking' },
    },
    readAt: { type: Date, default: null },
    createdAt: { type: Date, default: Date.now, index: { expireAfterSeconds: 90 * 24 * 60 * 60 } },
  },
  { timestamps: false }
);
NotificationSchema.index({ user: 1, createdAt: -1 });
NotificationSchema.index({ user: 1, readAt: 1 });

export default mongoose.models.Notification || mongoose.model('Notification', NotificationSchema);
