// The dialogs used by both dashboards: agreement, review, cancel, accept and decline.
import { useEffect, useState } from "react";
import { FileText, Info } from "lucide-react";
import Modal from "../ui/Modal";
import Button from "../ui/Button";
import Stars from "../ui/Stars";
import { getBooking } from "../../api/orders";
import { naira, PRICING_LABEL } from "../../utils/format";
import { priceLabel } from "./orders";

const field =
  "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400";

export function AgreementModal({
  bookingId,
  onClose,
  canConfirm,
  onConfirm,
  busy,
}) {
  const [state, setState] = useState({ loading: true, text: "", error: "" });
  useEffect(() => {
    if (!bookingId) return;
    setState({ loading: true, text: "", error: "" });
    getBooking(bookingId)
      .then(({ booking }) =>
        setState({
          loading: false,
          text: booking.agreement?.text || "No agreement text yet.",
          error: "",
        }),
      )
      .catch((err) =>
        setState({ loading: false, text: "", error: err.message }),
      );
  }, [bookingId]);

  return (
    <Modal
      open={!!bookingId}
      onClose={onClose}
      title="Booking agreement"
      size="lg"
      footer={
        <>
          <Button onClick={onClose}>Close</Button>
          {canConfirm && (
            <Button variant="primary" loading={busy} onClick={onConfirm}>
              Confirm agreement
            </Button>
          )}
        </>
      }
    >
      <p className="flex items-start gap-2 text-xs text-gray-600 bg-gray-50 border border-gray-200 rounded-md p-3 mb-4">
        <FileText className="w-4 h-4 shrink-0" />A sample agreement that records
        what both sides agreed. It is not a legal document, and bizzbridge does
        not handle payment.
      </p>
      {state.loading ?
        <div className="h-40 animate-pulse bg-gray-100 rounded" />
      : state.error ?
        <p className="text-red-700 text-sm">{state.error}</p>
      : <pre className="whitespace-pre-wrap font-mono text-[13px] leading-relaxed text-gray-800">
          {state.text}
        </pre>
      }
    </Modal>
  );
}

export function ReviewModal({ order, viewer, onClose, onSubmit, busy }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  useEffect(() => {
    setRating(0);
    setComment("");
  }, [order?.id]);
  const subject =
    viewer === "customer" ? order?.service?.title : order?.customer?.fullName;

  return (
    <Modal
      open={!!order}
      onClose={onClose}
      title={viewer === "customer" ? "Write a review" : "Review the customer"}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            loading={busy}
            disabled={!rating}
            onClick={() => onSubmit(rating, comment)}
          >
            Submit review
          </Button>
        </>
      }
    >
      <p className="text-sm text-gray-700 mb-3">{subject}</p>
      <p className="text-sm font-medium mb-1">Overall rating</p>
      <Stars value={rating} onChange={setRating} size="lg" />
      <label
        className="block text-sm font-medium mt-4 mb-1"
        htmlFor="review-comment"
      >
        Comment <span className="text-gray-400 font-normal">(optional)</span>
      </label>
      <textarea
        id="review-comment"
        rows={4}
        maxLength={500}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        className={field}
      />
      {viewer === "customer" && (
        <p className="text-xs text-gray-500 mt-2">
          Your rating is added to the service and the artisan's profile.
        </p>
      )}
    </Modal>
  );
}

const CANCEL_REASONS = [
  ["schedule_conflict", "Schedule conflict"],
  ["changed_mind", "Changed my mind"],
  ["price_disagreement", "Couldn't agree on price"],
  ["artisan_unavailable", "Artisan unavailable"],
  ["customer_unresponsive", "Customer not responding"],
  ["other", "Other"],
];

export function CancelBookingModal({ order, viewer, onClose, onSubmit, busy }) {
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  useEffect(() => {
    setReason("");
    setNote("");
  }, [order?.id]);
  const reasons = CANCEL_REASONS.filter(([id]) =>
    viewer === "customer" ?
      id !== "customer_unresponsive"
    : id !== "artisan_unavailable" && id !== "changed_mind",
  );

  return (
    <Modal
      open={!!order}
      onClose={onClose}
      title="Cancel booking"
      size="sm"
      footer={
        <>
          <Button onClick={onClose}>Keep booking</Button>
          <Button
            variant="danger"
            loading={busy}
            disabled={!reason}
            onClick={() => onSubmit(reason, note)}
          >
            Cancel booking
          </Button>
        </>
      }
    >
      <p className="text-sm text-gray-600 mb-3">
        The other party will see that the booking was cancelled and why.
      </p>
      <label className="block text-sm font-medium mb-1" htmlFor="cancel-reason">
        Reason
      </label>
      <select
        id="cancel-reason"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        className={field}
      >
        <option value="">Choose a reason</option>
        {reasons.map(([id, label]) => (
          <option key={id} value={id}>
            {label}
          </option>
        ))}
      </select>
      <label
        className="block text-sm font-medium mt-3 mb-1"
        htmlFor="cancel-note"
      >
        Note (optional)
      </label>
      <textarea
        id="cancel-note"
        rows={3}
        maxLength={300}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        className={field}
      />
    </Modal>
  );
}

export function AcceptRequestModal({ order, onClose, onSubmit, busy }) {
  const [message, setMessage] = useState("");
  const [quote, setQuote] = useState("");
  const [duration, setDuration] = useState("");
  useEffect(() => {
    setMessage("");
    setQuote(order?.budget ? String(order.budget) : "");
    setDuration("");
  }, [order?.id, order?.budget]);
  const negotiable = order?.pricingType === "negotiate";

  return (
    <Modal
      open={!!order}
      onClose={onClose}
      title="Accept request"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            loading={busy}
            onClick={() =>
              onSubmit({
                message,
                quotedPrice:
                  negotiable && quote !== "" ? Number(quote) : undefined,
                estimatedDuration: duration,
              })
            }
          >
            Accept and send agreement
          </Button>
        </>
      }
    >
      <div className="text-sm bg-gray-50 border border-gray-200 rounded-md p-3 mb-4">
        <p className="font-medium text-gray-900">{order?.service?.title}</p>
        <p className="text-gray-600 mt-0.5">
          {PRICING_LABEL[order?.pricingType]}
          {order?.tier ? ` · ${order.tier}` : ""} · {order && priceLabel(order)}
          {order?.budget ? ` · customer budget ${naira(order.budget)}` : ""}
        </p>
      </div>

      {negotiable ?
        <>
          <label className="block text-sm font-medium mb-1" htmlFor="quote">
            Your price (₦)
          </label>
          <input
            id="quote"
            type="number"
            min="0"
            inputMode="numeric"
            value={quote}
            onChange={(e) => setQuote(e.target.value)}
            className={field}
            placeholder="e.g. 45000"
          />
          <p className="text-xs text-gray-500 mt-1">
            Leave empty to agree the price in person.
          </p>
        </>
      : <p className="flex gap-2 text-xs text-gray-600 mb-1">
          <Info className="w-4 h-4 shrink-0" /> The listed price applies. Edit
          the listing if your price has changed.
        </p>
      }

      <label className="block text-sm font-medium mt-3 mb-1" htmlFor="duration">
        Estimated duration
      </label>
      <input
        id="duration"
        value={duration}
        onChange={(e) => setDuration(e.target.value)}
        className={field}
        placeholder="e.g. 2 weeks"
        maxLength={100}
      />

      <label
        className="block text-sm font-medium mt-3 mb-1"
        htmlFor="accept-message"
      >
        Message to the customer
      </label>
      <textarea
        id="accept-message"
        rows={3}
        maxLength={500}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        className={field}
        placeholder="Thanks! I can start on the date you picked."
      />
      <p className="text-xs text-gray-500 mt-3">
        Accepting creates a booking and a sample agreement. The customer
        confirms it before the job starts.
      </p>
    </Modal>
  );
}

export function DeclineRequestModal({ order, onClose, onSubmit, busy }) {
  const [reason, setReason] = useState("");
  useEffect(() => setReason(""), [order?.id]);
  return (
    <Modal
      open={!!order}
      onClose={onClose}
      title="Decline request"
      size="sm"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="danger"
            loading={busy}
            onClick={() => onSubmit(reason)}
          >
            Decline request
          </Button>
        </>
      }
    >
      <label
        className="block text-sm font-medium mb-1"
        htmlFor="decline-reason"
      >
        Reason shown to the customer (optional)
      </label>
      <textarea
        id="decline-reason"
        rows={3}
        maxLength={300}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        className={field}
        placeholder="Fully booked on that date"
      />
    </Modal>
  );
}
