// Connects order buttons to the API, the dialogs and toasts. Used by the dashboards and detail screens.
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useState } from 'react';
import { Platform } from 'react-native';

import * as api from '@/api/orders';
import { useToast } from '@/context/ToastContext';
import { useRefreshOrders } from '@/hooks/queries';
import { confirm } from '@/lib/confirm';
import { paths } from '@/lib/nav';
import type { ActionId, Order, Viewer } from '@/lib/orders';
import { AcceptSheet, AgreementSheet, CancelBookingSheet, DeclineSheet, ReviewSheet } from './OrderSheets';

export function useOrderActions(viewer: Viewer) {
  const toast = useToast();
  const refresh = useRefreshOrders();
  const [busy, setBusy] = useState<string | null>(null); // "action:id"
  const [open, setOpen] = useState<{ type: ActionId; order: Order } | null>(null);
  const close = () => setOpen(null);

  const run = async (action: ActionId, order: Order, request: () => Promise<unknown>, done: string) => {
    setBusy(`${action}:${order.id}`);
    try {
      await request();
      close();
      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      toast.success(done);
    } catch (err) {
      close(); // the toast sits under the sheet
      toast.error((err as Error).message);
    } finally {
      setBusy(null);
      await refresh();
    }
  };
  const confirmAgreement = (o: Order) => run('confirm', o, () => api.confirmBooking(o.id), 'Agreement confirmed. The job is now in progress.');

  const onAction = async (action: ActionId, o: Order) => {
    switch (action) {
      case 'confirm':
        return setOpen({ type: 'agreement', order: o }); // read it before agreeing to it
      case 'complete':
        if (await confirm('Mark as complete?', 'Do this once the work is finished. It can’t be undone.', 'Mark as complete')) {
          await run('complete', o, () => api.completeBooking(o.id), 'Marked as complete. You can leave a review now.');
        }
        return;
      case 'cancelRequest':
        if (await confirm('Cancel this request?', 'The artisan will no longer be able to accept it.', 'Cancel request')) {
          await run('cancelRequest', o, () => api.cancelRequest(o.id), 'Request cancelled');
        }
        return;
      case 'again':
        return router.push(paths.service(o.service!._id));
      case 'message':
        return router.push(paths.thread(o.requestId));
      default:
        return setOpen({ type: action, order: o });
    }
  };

  const o = open?.order;
  const base = o && { order: o, onClose: close, busy: !!busy };
  const sheets = !base || !o ? null : open.type === 'agreement' ? (
    <AgreementSheet {...base} canConfirm={viewer === 'customer' && o.status === 'awaiting_confirmation'} onConfirm={() => confirmAgreement(o)} />
  ) : open.type === 'review' ? (
    <ReviewSheet {...base} viewer={viewer} onSubmit={(rating, comment) => run('review', o, () => api.reviewBooking(o.id, rating, comment), 'Thanks for your review')} />
  ) : open.type === 'cancelBooking' ? (
    <CancelBookingSheet {...base} viewer={viewer} onSubmit={(reason, note) => run('cancelBooking', o, () => api.cancelBooking(o.id, reason, note), 'Booking cancelled')} />
  ) : open.type === 'accept' ? (
    <AcceptSheet {...base} onSubmit={(body) => run('accept', o, () => api.acceptRequest(o.id, body), 'Request accepted. The customer will confirm the agreement.')} />
  ) : open.type === 'decline' ? (
    <DeclineSheet {...base} onSubmit={(reason) => run('decline', o, () => api.declineRequest(o.id, reason), 'Request declined')} />
  ) : null;

  return { onAction, sheets, busy };
}
