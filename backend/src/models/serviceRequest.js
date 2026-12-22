// A customer's request for a specific service. It is the "order placed" step:
// the artisan either accepts it (which creates a Booking) or declines it.
//
// Lifecycle:  pending ──accept──▶ booked
//                │  └──decline──▶ declined
//                ├──cancel (customer)──▶ cancelled
//                └──(7 days, no reply)──▶ expired
import mongoose from 'mongoose';

export const REQUEST_STATUSES = ['pending', 'booked', 'declined', 'cancelled', 'expired'];
export const REQUEST_TTL_DAYS = 7;

class RequestStateError extends Error {
  constructor(message, status = 409) {
    super(message);
    this.status = status;
  }
}
export { RequestStateError };

const ServiceRequestSchema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    artisan: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },

    // What the customer is asking for
    message: { type: String, required: [true, 'Describe what you need'], trim: true, maxlength: 1000 },
    selectedCategory: { type: String, trim: true, default: null }, // tier name for "categorized" pricing
    budget: { type: Number, min: 0, default: null }, // optional, mostly for negotiable services
    preferredDate: { type: Date, required: [true, 'Pick a preferred start date'] },
    location: {
      lga: { type: String, required: [true, 'Choose an LGA'], trim: true },
      address: { type: String, trim: true, maxlength: 200 },
      landmark: { type: String, trim: true, maxlength: 100 },
    },

    // Snapshot of the price shown to the customer when they sent the request
    listedPrice: { type: Number, default: null },

    status: { type: String, enum: REQUEST_STATUSES, default: 'pending', index: true },

    artisanResponse: {
      message: { type: String, trim: true, maxlength: 500 },
      quotedPrice: { type: Number, min: 0 },
      estimatedDuration: { type: String, trim: true, maxlength: 100 },
      declineReason: { type: String, trim: true, maxlength: 300 },
      respondedAt: Date,
    },

    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', default: null },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + REQUEST_TTL_DAYS * 24 * 60 * 60 * 1000),
    },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

// A plain index (not a TTL index): expired requests are marked, never deleted,
// because bookings and history point at them.
ServiceRequestSchema.index({ expiresAt: 1 });
ServiceRequestSchema.index({ customer: 1, createdAt: -1 });
ServiceRequestSchema.index({ artisan: 1, status: 1, createdAt: -1 });

ServiceRequestSchema.virtual('isOpen').get(function () {
  return this.status === 'pending';
});

const sameId = (a, b) => a && b && a.toString() === (b._id || b).toString();

ServiceRequestSchema.methods.assertPending = function () {
  if (this.status !== 'pending') {
    throw new RequestStateError(`This request is already ${this.status}.`);
  }
  if (this.expiresAt && this.expiresAt < new Date()) {
    throw new RequestStateError('This request has expired.');
  }
};

ServiceRequestSchema.methods.decline = function (artisanId, reason) {
  if (!sameId(this.artisan, artisanId)) throw new RequestStateError('Only the artisan can decline this request.', 403);
  this.assertPending();
  this.status = 'declined';
  this.artisanResponse = { ...(this.artisanResponse || {}), declineReason: reason || '', respondedAt: new Date() };
  return this;
};

ServiceRequestSchema.methods.cancel = function (customerId) {
  if (!sameId(this.customer, customerId)) throw new RequestStateError('Only the customer can cancel this request.', 403);
  this.assertPending();
  this.status = 'cancelled';
  return this;
};

// Marks every open request past its expiry date. Called lazily before listing requests,
// so no cron job is needed.
ServiceRequestSchema.statics.expireStale = function (filter = {}) {
  return this.updateMany(
    { ...filter, status: 'pending', expiresAt: { $lt: new Date() } },
    { $set: { status: 'expired' } }
  );
};

export default mongoose.models.ServiceRequest || mongoose.model('ServiceRequest', ServiceRequestSchema);
