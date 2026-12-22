// Wires order-card actions to the API, the dialogs and toasts. Used by both dashboards.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as api from '../../api/orders';
import { useToast } from '../ui/Toast';
import { AcceptRequestModal, AgreementModal, CancelBookingModal, DeclineRequestModal, ReviewModal } from './OrderModals';

export default function useOrderActions(viewer, refresh) {
  const toast = useToast();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(null); // "action:id"
  const [modal, setModal] = useState({ type: null, order: null });
  const close = () => setModal({ type: null, order: null });

  const run = async (key, fn, success) => {
    setBusy(key);
    try {
      const res = await fn();
      toast.success(success || res?.message || 'Done');
      close();
      await refresh();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(null);
    }
  };

  const handleAction = (action, order) => {
    switch (action) {
      case 'confirm':
        return run(`confirm:${order.id}`, () => api.confirmBooking(order.id), 'Agreement confirmed. The job is now in progress.');
      case 'complete':
        return run(`complete:${order.id}`, () => api.completeBooking(order.id), 'Marked as complete. You can leave a review now.');
      case 'cancelRequest':
        return run(`cancelRequest:${order.id}`, () => api.cancelRequest(order.id), 'Request cancelled');
      case 'again':
        return navigate(`/services/${order.service._id}`);
      default:
        return setModal({ type: action, order });
    }
  };

  const { type, order } = modal;
  const modals = (
    <>
      <AgreementModal
        bookingId={type === 'agreement' ? order?.id : null}
        onClose={close}
        canConfirm={viewer === 'customer' && order?.status === 'awaiting_confirmation'}
        busy={busy === `confirm:${order?.id}`}
        onConfirm={() => run(`confirm:${order.id}`, () => api.confirmBooking(order.id), 'Agreement confirmed. The job is now in progress.')}
      />
      <ReviewModal
        order={type === 'review' ? order : null}
        viewer={viewer}
        onClose={close}
        busy={busy === `review:${order?.id}`}
        onSubmit={(rating, comment) => run(`review:${order.id}`, () => api.reviewBooking(order.id, rating, comment), 'Thanks for your review')}
      />
      <CancelBookingModal
        order={type === 'cancelBooking' ? order : null}
        viewer={viewer}
        onClose={close}
        busy={busy === `cancelBooking:${order?.id}`}
        onSubmit={(reason, note) => run(`cancelBooking:${order.id}`, () => api.cancelBooking(order.id, reason, note), 'Booking cancelled')}
      />
      <AcceptRequestModal
        order={type === 'accept' ? order : null}
        onClose={close}
        busy={busy === `accept:${order?.id}`}
        onSubmit={(payload) => run(`accept:${order.id}`, () => api.acceptRequest(order.id, payload), 'Request accepted. The customer will confirm the agreement.')}
      />
      <DeclineRequestModal
        order={type === 'decline' ? order : null}
        onClose={close}
        busy={busy === `decline:${order?.id}`}
        onSubmit={(reason) => run(`decline:${order.id}`, () => api.declineRequest(order.id, reason), 'Request declined')}
      />
    </>
  );

  return { handleAction, modals, busy };
}
