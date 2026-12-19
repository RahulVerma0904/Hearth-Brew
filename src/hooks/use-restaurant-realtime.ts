'use client';

import { useEffect, useRef, useState } from 'react';
import type { RealtimeEvent } from '@/types/domain';

export function useRestaurantRealtime(
  restaurantSlug: string,
  onEvent: (event: RealtimeEvent) => void
) {
  const [connected, setConnected] = useState(false);
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  useEffect(() => {
    if (!restaurantSlug) return;
    let es: EventSource | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let disposed = false;

    const connect = () => {
      if (disposed) return;
      es = new EventSource(`/api/realtime/stream?restaurant=${encodeURIComponent(restaurantSlug)}`);

      es.addEventListener('connected', () => {
        setConnected(true);
      });

      const eventTypes: RealtimeEvent['type'][] = [
        'order.created',
        'order.item.status_changed',
        'ticket.updated',
        'waiter_call.created',
        'waiter_call.acknowledged',
        'waiter_call.resolved',
        'table.state_changed',
        'payment.succeeded',
        'menu.availability_changed',
        'review.created',
      ];

      for (const type of eventTypes) {
        es.addEventListener(type, (e) => {
          try {
            const data = JSON.parse((e as MessageEvent).data) as RealtimeEvent;
            onEventRef.current(data);
          } catch {
            // ignore malformed event
          }
        });
      }

      es.onerror = () => {
        setConnected(false);
        es?.close();
        if (!disposed) {
          retryTimer = setTimeout(connect, 2000);
        }
      };
    };

    connect();

    return () => {
      disposed = true;
      if (retryTimer) clearTimeout(retryTimer);
      es?.close();
    };
  }, [restaurantSlug]);

  return { connected };
}
