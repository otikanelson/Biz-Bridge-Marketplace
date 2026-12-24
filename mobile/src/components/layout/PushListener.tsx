// Opens the right screen when a push message is tapped, and refreshes data when one arrives.
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect } from 'react';

import { useAuth } from '@/context/AuthContext';
import { keys } from '@/hooks/queries';
import { notificationHref } from '@/lib/nav';
import { loadNotifications } from '@/lib/push';

type PushData = { type?: string; requestId?: string; bookingId?: string };

export function PushListener() {
  const { isAuthenticated } = useAuth();
  const qc = useQueryClient();

  useEffect(() => {
    if (!isAuthenticated) return;
    let stop = () => {};
    let cancelled = false;
    loadNotifications().then((N) => {
      if (!N || cancelled) return;
      N.setNotificationHandler({
        handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
      });
      const open = (raw: unknown) => {
        const data = (raw ?? {}) as PushData;
        router.push(notificationHref({ type: data.type, data }));
      };
      const last = N.getLastNotificationResponse(); // the tap that launched the app
      if (last) {
        open(last.notification.request.content.data);
        N.clearLastNotificationResponse();
      }
      const tapped = N.addNotificationResponseReceivedListener((r) => open(r.notification.request.content.data));
      const arrived = N.addNotificationReceivedListener(() => {
        [keys.unread, keys.notifications, keys.orders, keys.threads, ['thread']].forEach((queryKey) => qc.invalidateQueries({ queryKey }));
      });
      stop = () => { tapped.remove(); arrived.remove(); };
    });
    return () => { cancelled = true; stop(); };
  }, [isAuthenticated, qc]);

  return null;
}
