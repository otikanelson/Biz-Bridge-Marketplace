// A booking is created when an artisan accepts a service request.
//
// Lifecycle:  awaiting_confirmation ──customer confirms agreement──▶ in_progress
//                      │                                                │
//                      └──────────── cancel (either party) ─────────────┤
//                                                                       ▼
//                                            completed (customer marks done) / cancelled
//
// The artisan accepts the agreement implicitly by accepting the request, so only the
// customer has to confirm it. bizzbridge never handles payment: `price` is a record of
// what was agreed, settled directly between the two parties.
import mongoose from "mongoose";

export const BOOKING_STATUSES = [
  "awaiting_confirmation",
  "in_progress",
  "completed",
  "cancelled",
];
export const CANCEL_REASONS = [
  "schedule_conflict",
  "changed_mind",
  "price_disagreement",
  "artisan_unavailable",
  "customer_unresponsive",
  "other",
];

export class BookingStateError extends Error {
  constructor(message, status = 409) {
    super(message);
    this.status = status;
  }
}

const reviewSchema = new mongoose.Schema(
  {
    rating: { type: Number, min: 1, max: 5, required: true },
    comment: { type: String, trim: true, maxlength: 500 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const BookingSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    artisan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: true,
    },
    serviceRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ServiceRequest",
      required: true,
      unique: true,
    },

    title: { type: String, required: true, trim: true },
    notes: { type: String, trim: true, maxlength: 1000 }, // the customer's original message
    scheduledDate: { type: Date, required: true },
    location: {
      lga: { type: String, trim: true },
      address: { type: String, trim: true },
      landmark: { type: String, trim: true },
    },

    price: {
      pricingType: {
        type: String,
        enum: ["fixed", "negotiate", "categorized"],
        required: true,
      },
      tier: { type: String, default: null },
      amount: { type: Number, min: 0, default: null }, // null = "to be agreed in person"
      currency: { type: String, default: "NGN" },
    },
    duration: { type: String, trim: true },
    artisanMessage: { type: String, trim: true, maxlength: 500 },

    status: {
      type: String,
      enum: BOOKING_STATUSES,
      default: "awaiting_confirmation",
      index: true,
    },
    timeline: [
      {
        _id: false,
        status: { type: String, enum: BOOKING_STATUSES },
        at: { type: Date, default: Date.now },
        by: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        note: String,
      },
    ],

    agreement: {
      text: String,
      generatedAt: Date,
      artisanAcceptedAt: Date,
      customerAcceptedAt: Date,
    },

    cancellation: {
      by: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      reason: { type: String, enum: CANCEL_REASONS },
      note: { type: String, trim: true, maxlength: 300 },
      at: Date,
    },

    completedAt: Date,
    reviews: {
      byCustomer: { type: reviewSchema, default: undefined },
      byArtisan: { type: reviewSchema, default: undefined },
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

BookingSchema.index({ customer: 1, status: 1, createdAt: -1 });
BookingSchema.index({ artisan: 1, status: 1, createdAt: -1 });

const idOf = (v) => (v && v._id ? v._id : v)?.toString();

BookingSchema.methods.partyOf = function (userId) {
  const id = userId?.toString();
  if (idOf(this.customer) === id) return "customer";
  if (idOf(this.artisan) === id) return "artisan";
  return null;
};

BookingSchema.methods.pushStatus = function (status, by, note) {
  this.status = status;
  this.timeline.push({ status, by, note, at: new Date() });
};

BookingSchema.methods.confirmAgreement = function (userId) {
  if (this.partyOf(userId) !== "customer")
    throw new BookingStateError(
      "Only the customer confirms the agreement.",
      403,
    );
  if (this.status !== "awaiting_confirmation")
    throw new BookingStateError(
      "This agreement has already been confirmed or closed.",
    );
  this.agreement.customerAcceptedAt = new Date();
  this.pushStatus("in_progress", userId, "Customer confirmed the agreement");
  return this;
};

BookingSchema.methods.complete = function (userId) {
  if (this.partyOf(userId) !== "customer")
    throw new BookingStateError(
      "Only the customer can mark the job as complete.",
      403,
    );
  if (this.status !== "in_progress")
    throw new BookingStateError("Only bookings in progress can be completed.");
  this.completedAt = new Date();
  this.pushStatus("completed", userId, "Customer marked the job as complete");
  return this;
};

BookingSchema.methods.cancel = function (userId, reason, note) {
  if (!this.partyOf(userId))
    throw new BookingStateError("You are not part of this booking.", 403);
  if (!["awaiting_confirmation", "in_progress"].includes(this.status)) {
    throw new BookingStateError(
      `A ${this.status.replace("_", " ")} booking can't be cancelled.`,
    );
  }
  if (!CANCEL_REASONS.includes(reason))
    throw new BookingStateError("Choose a cancellation reason.", 400);
  this.cancellation = { by: userId, reason, note, at: new Date() };
  this.pushStatus("cancelled", userId, note || reason);
  return this;
};

// Returns 'customer' or 'artisan' — whoever left the review.
BookingSchema.methods.addReview = function (userId, rating, comment) {
  const party = this.partyOf(userId);
  if (!party)
    throw new BookingStateError("You are not part of this booking.", 403);
  if (this.status !== "completed")
    throw new BookingStateError(
      "You can review a booking once it is completed.",
    );
  const key = party === "customer" ? "byCustomer" : "byArtisan";
  if (this.reviews?.[key]?.rating)
    throw new BookingStateError("You have already reviewed this booking.");
  const value = Number(rating);
  if (!Number.isInteger(value) || value < 1 || value > 5)
    throw new BookingStateError("Rating must be 1 to 5 stars.", 400);
  this.set(`reviews.${key}`, {
    rating: value,
    comment: comment?.trim() || "",
    createdAt: new Date(),
  });
  return party;
};

export default mongoose.models.Booking ||
  mongoose.model("Booking", BookingSchema);
