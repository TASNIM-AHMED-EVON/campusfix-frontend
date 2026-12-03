import { useCallback, useEffect, useState } from 'react';
import client from '../api/client.js';

/** Fired by pages after they change notifications, so the navigation badge updates straight away. */
export const NOTIFICATIONS_CHANGED = 'notifications:changed';

const REFRESH_MS = 30_000;

/** Number of unread notifications, refreshed every 30 seconds and whenever notifications change. */
export default function useUnreadCount(enabled = true) {
  const [count, setCount] = useState(0);

  const refresh = useCallback(
    () =>
      client
        .get('/api/notifications/unread-count')
        .then(({ data }) => setCount(data?.count ?? 0))
        .catch(() => {
          // A failed refresh keeps the previous number
        }),
    [],
  );

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }
    refresh();
    const timer = setInterval(refresh, REFRESH_MS);
    window.addEventListener(NOTIFICATIONS_CHANGED, refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener(NOTIFICATIONS_CHANGED, refresh);
    };
  }, [enabled, refresh]);

  return count;
}
