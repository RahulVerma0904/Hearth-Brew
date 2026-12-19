import type { KitchenTicket, Order, OrderItem, RestaurantSettings } from '@/types/domain';

export type SlaTier = 'green' | 'amber' | 'red';

export function formatTableLabel(tableCode: string): string {
  const match = /^T(\d+)$/i.exec(tableCode.trim());
  if (match) {
    return `TABLE ${match[1].padStart(2, '0')}`;
  }
  return `TABLE ${tableCode.toUpperCase()}`;
}

export function formatOrderNumber(orderNumber: number): string {
  return `ORDER #${String(orderNumber).padStart(3, '0')}`;
}

export function formatElapsedMMSS(createdAt: string, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((nowMs - new Date(createdAt).getTime()) / 1000));
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getSlaTier(
  createdAt: string,
  nowMs: number,
  settings: Pick<RestaurantSettings, 'sla_amber_minutes' | 'sla_red_minutes'> | null
): SlaTier {
  const amber = settings?.sla_amber_minutes ?? 10;
  const red = settings?.sla_red_minutes ?? 15;
  const elapsedMin = Math.max(0, (nowMs - new Date(createdAt).getTime()) / 60000);
  if (elapsedMin >= red) return 'red';
  if (elapsedMin >= amber) return 'amber';
  return 'green';
}

export function formatEtaCountdown(estimatedReadyAt: string | null, nowMs: number): string | null {
  if (!estimatedReadyAt) return null;
  const diffSec = Math.ceil((new Date(estimatedReadyAt).getTime() - nowMs) / 1000);
  if (diffSec <= 0) return 'DUE NOW';
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

export interface AllDayCountEntry {
  key: string;
  name: string;
  variantName?: string;
  stationId: string;
  pendingQty: number;
  cookingQty: number;
  readyQty: number;
  totalActiveQty: number;
}

export function computeAllDayCounts(
  tickets: KitchenTicket[],
  ordersById: Map<string, Order>,
  stationFilterId: string | 'all'
): AllDayCountEntry[] {
  const activeTickets = tickets.filter(
    (t) => t.status !== 'bumped' && (stationFilterId === 'all' || t.station_id === stationFilterId)
  );

  const map = new Map<string, AllDayCountEntry>();

  for (const ticket of activeTickets) {
    const order = ordersById.get(ticket.order_id);
    if (!order) continue;

    const stationItems: OrderItem[] = order.items.filter(
      (i) => i.station_id === ticket.station_id && i.status !== 'rejected' && i.status !== 'served'
    );

    for (const item of stationItems) {
      const key = `${item.station_id}::${item.name}::${item.variant_name ?? ''}`;
      const existing = map.get(key) ?? {
        key,
        name: item.name,
        variantName: item.variant_name,
        stationId: item.station_id,
        pendingQty: 0,
        cookingQty: 0,
        readyQty: 0,
        totalActiveQty: 0,
      };

      if (item.status === 'pending') {
        existing.pendingQty += item.quantity;
        existing.totalActiveQty += item.quantity;
      } else if (item.status === 'cooking') {
        existing.cookingQty += item.quantity;
        existing.totalActiveQty += item.quantity;
      } else if (item.status === 'ready') {
        existing.readyQty += item.quantity;
      }

      map.set(key, existing);
    }
  }

  return Array.from(map.values())
    .filter((e) => e.totalActiveQty > 0 || e.readyQty > 0)
    .sort((a, b) => b.totalActiveQty - a.totalActiveQty || a.name.localeCompare(b.name));
}
