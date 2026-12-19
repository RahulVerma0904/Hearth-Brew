import { EventEmitter } from 'events';
import type { RealtimeEvent } from '@/types/domain';

const globalForRealtime = globalThis as unknown as {
  __zaikaRealtimeBus?: EventEmitter;
};

const bus = globalForRealtime.__zaikaRealtimeBus ?? new EventEmitter();
bus.setMaxListeners(200);
if (!globalForRealtime.__zaikaRealtimeBus) {
  globalForRealtime.__zaikaRealtimeBus = bus;
}

export function publishRealtimeEvent(event: RealtimeEvent): void {
  bus.emit(`restaurant:${event.restaurant_slug}`, event);
  if (event.table_code) {
    bus.emit(`table:${event.restaurant_slug}:${event.table_code}`, event);
  }
}

export function subscribeRestaurantEvents(
  restaurantSlug: string,
  listener: (event: RealtimeEvent) => void
): () => void {
  const channel = `restaurant:${restaurantSlug}`;
  bus.on(channel, listener);
  return () => {
    bus.off(channel, listener);
  };
}
