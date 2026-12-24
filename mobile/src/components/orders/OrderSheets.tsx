// The dialogs behind order actions: agreement, review, cancel, accept and decline.
import { Info } from 'lucide-react-native';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Card';
import { Input } from '@/components/ui/Field';
import { Select } from '@/components/ui/Select';
import { Sheet } from '@/components/ui/Sheet';
import { Stars } from '@/components/ui/Stars';
import { ErrorState, Loading } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { useBooking } from '@/hooks/queries';
import { customerName, PRICING_LABEL } from '@/lib/format';
import { priceLabel, type Order, type Viewer } from '@/lib/orders';
import type { CancelReason } from '@/types';

type Base = { order: Order; onClose: () => void; busy: boolean };
const grow = { flex: 1 };

export function AgreementSheet({ order, onClose, busy, canConfirm, onConfirm }: Base & { canConfirm: boolean; onConfirm: () => void }) {
  const { data, error, isPending, refetch } = useBooking(order.id);
  return (
    <Sheet
      open
      onClose={onClose}
      title="Booking agreement"
      footer={
        <>
          <Button title="Close" onPress={onClose} style={grow} />
          {canConfirm && <Button title="Confirm" accessibilityLabel="Confirm agreement" variant="primary" loading={busy} disabled={!data} onPress={onConfirm} style={grow} />}
        </>
      }
    >
      <Notice icon={Info}>A sample agreement that records what both sides agreed. It is not a legal document, and bizzbridge does not handle payment.</Notice>
      {isPending ? <Loading /> : error ? <ErrorState error={error} onRetry={refetch} /> : <Text size={13} selectable>{data.agreement?.text || 'No agreement text yet.'}</Text>}
    </Sheet>
  );
}

export function ReviewSheet({ order, onClose, busy, viewer, onSubmit }: Base & { viewer: Viewer; onSubmit: (rating: number, comment: string) => void }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  return (
    <Sheet
      open
      onClose={onClose}
      title={viewer === 'customer' ? 'Write a review' : 'Review the customer'}
      footer={
        <>
          <Button title="Cancel" onPress={onClose} style={grow} />
          <Button title="Submit review" variant="primary" loading={busy} disabled={!rating} onPress={() => onSubmit(rating, comment.trim())} style={grow} />
        </>
      }
    >
      <Text color="textMuted">{viewer === 'customer' ? order.title : customerName(order.customer)}</Text>
      <Stars value={rating} onChange={setRating} size={36} />
      <Input label="Comment" optional multiline maxLength={500} value={comment} onChangeText={setComment} />
      {viewer === 'customer' && <Text size={12} color="textSubtle">Your rating and comment are public. Only your first name and last initial are shown.</Text>}
    </Sheet>
  );
}

const REASONS: { value: CancelReason; label: string; only?: Viewer }[] = [
  { value: 'schedule_conflict', label: 'Schedule conflict' },
  { value: 'changed_mind', label: 'Changed my mind', only: 'customer' },
  { value: 'price_disagreement', label: 'Couldn’t agree on price' },
  { value: 'artisan_unavailable', label: 'Artisan unavailable', only: 'customer' },
  { value: 'customer_unresponsive', label: 'Customer not responding', only: 'artisan' },
  { value: 'other', label: 'Other' },
];
export function CancelBookingSheet({ onClose, busy, viewer, onSubmit }: Base & { viewer: Viewer; onSubmit: (reason: CancelReason, note: string) => void }) {
  const [reason, setReason] = useState<CancelReason | ''>('');
  const [note, setNote] = useState('');
  return (
    <Sheet
      open
      onClose={onClose}
      title="Cancel booking"
      footer={
        <>
          <Button title="Keep booking" onPress={onClose} style={grow} />
          <Button title="Cancel booking" variant="danger" loading={busy} disabled={!reason} onPress={() => reason && onSubmit(reason, note.trim())} style={grow} />
        </>
      }
    >
      <Text color="textMuted">The other person will see that the booking was cancelled and why.</Text>
      <Select label="Reason" placeholder="Choose a reason" value={reason} options={REASONS.filter((r) => !r.only || r.only === viewer)} onChange={setReason} />
      <Input label="Note" optional multiline maxLength={300} value={note} onChangeText={setNote} />
    </Sheet>
  );
}

type AcceptBody = { message?: string; quotedPrice?: number; estimatedDuration?: string };
export function AcceptSheet({ order, onClose, busy, onSubmit }: Base & { onSubmit: (body: AcceptBody) => void }) {
  const negotiable = (order.pricingType ?? 'negotiate') === 'negotiate';
  const [quote, setQuote] = useState(order.budget ? String(order.budget) : '');
  const [duration, setDuration] = useState('');
  const [message, setMessage] = useState('');
  return (
    <Sheet
      open
      onClose={onClose}
      title="Accept request"
      footer={
        <>
          <Button title="Cancel" onPress={onClose} style={grow} />
          <Button
            title="Accept request"
            variant="primary"
            loading={busy}
            style={grow}
            onPress={() => onSubmit({ message: message.trim(), estimatedDuration: duration.trim(), quotedPrice: negotiable && quote ? Number(quote) : undefined })}
          />
        </>
      }
    >
      {negotiable ? (
        <Input label="Your price (₦)" optional hint="Leave empty to agree the price in person." keyboardType="number-pad" value={quote} onChangeText={(t) => setQuote(t.replace(/\D/g, ''))} placeholder="e.g. 45000" />
      ) : (
        <Notice icon={Info}>{`${PRICING_LABEL[order.pricingType!]}: ${priceLabel(order)}. The listed price applies. Edit the listing if your price has changed.`}</Notice>
      )}
      <Input label="Estimated duration" optional maxLength={100} value={duration} onChangeText={setDuration} placeholder="e.g. 2 weeks" />
      <Input label="Message to the customer" optional multiline maxLength={500} value={message} onChangeText={setMessage} placeholder="Thanks! I can start on the date you picked." />
      <Text size={12} color="textSubtle">Accepting creates a booking and a sample agreement. The customer confirms it before the job starts.</Text>
    </Sheet>
  );
}

export function DeclineSheet({ onClose, busy, onSubmit }: Base & { onSubmit: (reason: string) => void }) {
  const [reason, setReason] = useState('');
  return (
    <Sheet
      open
      onClose={onClose}
      title="Decline request"
      footer={
        <>
          <Button title="Cancel" onPress={onClose} style={grow} />
          <Button title="Decline request" variant="danger" loading={busy} onPress={() => onSubmit(reason.trim())} style={grow} />
        </>
      }
    >
      <Input label="Reason shown to the customer" optional multiline maxLength={300} value={reason} onChangeText={setReason} placeholder="Fully booked on that date" />
    </Sheet>
  );
}
