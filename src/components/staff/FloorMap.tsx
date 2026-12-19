'use client';

import React, { useState } from 'react';
import { LayoutGrid, Map as MapIcon, Smartphone, Users, Clock } from 'lucide-react';
import type {
  Guest,
  Order,
  RestaurantTable,
  TableSession,
  WaiterCall,
  Zone,
} from '@/types/domain';
import { formatCurrency } from '@/lib/pricing';
import { formatElapsedSeconds, TABLE_STATE_META, type SessionFinancials } from './types';

interface FloorMapProps {
  tables: RestaurantTable[];
  zones: Zone[];
  sessions: TableSession[];
  guests: Guest[];
  orders: Order[];
  waiterCalls: WaiterCall[];
  financialsBySession: Record<string, SessionFinancials>;
  currencySymbol: string;
  selectedTableId: string | null;
  onSelectTable: (tableId: string) => void;
  nowMs: number;
}

export function FloorMap({
  tables,
  zones,
  sessions,
  guests,
  orders,
  waiterCalls,
  financialsBySession,
  currencySymbol,
  selectedTableId,
  onSelectTable,
  nowMs,
}: FloorMapProps) {
  const [layoutMode, setLayoutMode] = useState<'map' | 'grid'>('map');
  const [selectedZoneId, setSelectedZoneId] = useState<string>('all');

  const filteredTables =
    selectedZoneId === 'all' ? tables : tables.filter((t) => t.zone_id === selectedZoneId);

  const sessionByTableId = new Map<string, TableSession>();
  for (const s of sessions) {
    if (s.status === 'active') sessionByTableId.set(s.table_id, s);
  }

  const renderTableCard = (table: RestaurantTable, isPositioned: boolean) => {
    const session = sessionByTableId.get(table.id);
    const tableGuests = session ? guests.filter((g) => g.session_id === session.id) : [];
    const tableOrders = session ? orders.filter((o) => o.session_id === session.id) : [];
    const activeCall = waiterCalls.find(
      (c) => c.table_id === table.id && c.status !== 'resolved'
    );
    const financials = session ? financialsBySession[session.id] : undefined;
    const zone = zones.find((z) => z.id === table.zone_id);
    const meta = TABLE_STATE_META[table.state];
    const isSelected = selectedTableId === table.id;
    const hasNeedsHelp = table.state === 'needs_help' || Boolean(activeCall);

    return (
      <button
        key={table.id}
        type="button"
        onClick={() => onSelectTable(table.id)}
        style={
          isPositioned
            ? {
                position: 'absolute',
                left: `${table.pos_x}px`,
                top: `${table.pos_y}px`,
                width: '168px',
              }
            : undefined
        }
        className={`text-left rounded-2xl bg-[#131316] border p-3.5 transition-all cursor-pointer select-none ${
          meta.borderClass
        } ${
          isSelected
            ? 'ring-2 ring-[#FF5A2B] border-[#FF5A2B] shadow-[0_0_24px_rgba(255,90,43,0.22)]'
            : ''
        } ${hasNeedsHelp && table.state !== 'needs_help' ? 'animate-pulse-ring border-red-500/70' : ''}`}
      >
        {/* Top Row: Table Code + State Badge */}
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5">
            <span className="text-base font-bold text-white tracking-tight">{table.code}</span>
            <span className="inline-flex items-center gap-0.5 text-[11px] text-zinc-500">
              <Users className="w-3 h-3" />
              {table.capacity}
            </span>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full border text-[9px] font-mono-label ${meta.badgeClass}`}
          >
            {meta.label}
          </span>
        </div>

        {/* Zone / Label */}
        <div className="text-[11px] text-zinc-400 truncate mb-2.5">
          {zone ? zone.name : table.label}
        </div>

        {/* Live Waiter-Call Timer */}
        {activeCall && (
          <div className="mb-2.5 px-2 py-1 rounded-lg bg-red-500/15 border border-red-500/35 flex items-center justify-between text-[11px] text-red-300">
            <span className="font-mono-label text-[9px] uppercase">{activeCall.reason}</span>
            <span className="inline-flex items-center gap-1 font-mono font-semibold">
              <Clock className="w-3 h-3" />
              {formatElapsedSeconds(activeCall.created_at, nowMs)}
            </span>
          </div>
        )}

        {/* Guest Chips & Phone Count */}
        <div className="flex items-center justify-between gap-2 min-h-[24px]">
          <div className="flex items-center -space-x-1 overflow-hidden">
            {tableGuests.length > 0 ? (
              tableGuests.slice(0, 4).map((g) => (
                <span
                  key={g.id}
                  title={g.display_name}
                  className="w-6 h-6 rounded-full bg-[#1F1F25] border border-white/15 text-[10px] font-semibold text-zinc-200 flex items-center justify-center"
                >
                  {g.chip_label}
                </span>
              ))
            ) : (
              <span className="text-[11px] text-zinc-600">No guests</span>
            )}
            {tableGuests.length > 4 && (
              <span className="w-6 h-6 rounded-full bg-zinc-800 border border-white/15 text-[9px] text-zinc-300 flex items-center justify-center">
                +{tableGuests.length - 4}
              </span>
            )}
          </div>

          <div className="inline-flex items-center gap-1 text-[11px] text-zinc-400 shrink-0">
            <Smartphone className="w-3.5 h-3.5 text-zinc-500" />
            <span>{tableGuests.length}</span>
          </div>
        </div>

        {/* Running Bill */}
        {financials && tableOrders.length > 0 && (
          <div className="mt-2.5 pt-2 border-t border-white/[0.07] flex items-center justify-between text-xs">
            <span className="text-zinc-500 text-[11px]">{tableOrders.length} rnd</span>
            <span className="font-semibold text-white">
              {formatCurrency(financials.total_paise, currencySymbol)}
            </span>
          </div>
        )}
      </button>
    );
  };

  // Compute canvas dimensions from pos_x / pos_y
  const maxX = Math.max(580, ...filteredTables.map((t) => t.pos_x + 200));
  const maxY = Math.max(380, ...filteredTables.map((t) => t.pos_y + 185));

  return (
    <section className="flex-1 min-w-0 flex flex-col">
      {/* Toolbar: Zone Filters + Layout Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setSelectedZoneId('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
              selectedZoneId === 'all'
                ? 'bg-[#FF5A2B]/15 border-[#FF5A2B]/50 text-white'
                : 'bg-[#131316] border-white/[0.09] text-zinc-400 hover:text-white'
            }`}
          >
            All Zones ({tables.length})
          </button>
          {zones.map((z) => {
            const count = tables.filter((t) => t.zone_id === z.id).length;
            const active = selectedZoneId === z.id;
            return (
              <button
                key={z.id}
                type="button"
                onClick={() => setSelectedZoneId(z.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                  active
                    ? 'bg-[#FF5A2B]/15 border-[#FF5A2B]/50 text-white'
                    : 'bg-[#131316] border-white/[0.09] text-zinc-400 hover:text-white'
                }`}
              >
                {z.name} ({count})
              </button>
            );
          })}
        </div>

        {/* Layout Toggle */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#131316] border border-white/[0.09]">
          <button
            type="button"
            onClick={() => setLayoutMode('map')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              layoutMode === 'map'
                ? 'bg-white/10 text-white'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <MapIcon className="w-3.5 h-3.5" />
            Floor Map
          </button>
          <button
            type="button"
            onClick={() => setLayoutMode('grid')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              layoutMode === 'grid'
                ? 'bg-white/10 text-white'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Grid
          </button>
        </div>
      </div>

      {/* Floor Map Canvas or Responsive Grid */}
      {layoutMode === 'map' ? (
        <div className="rounded-2xl bg-[#131316]/60 border border-white/[0.09] overflow-x-auto">
          <div
            className="relative"
            style={{
              minWidth: `${maxX}px`,
              height: `${maxY}px`,
              backgroundImage:
                'radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px)',
              backgroundSize: '24px 24px',
            }}
          >
            {filteredTables.map((table) => renderTableCard(table, true))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {filteredTables.map((table) => renderTableCard(table, false))}
        </div>
      )}
    </section>
  );
}
