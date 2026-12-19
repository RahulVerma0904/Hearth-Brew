'use client';

import React, { useMemo, useState } from 'react';
import { Minus, Plus, Search, Send, ShoppingBag, Trash2, X } from 'lucide-react';
import type {
  CartItemInput,
  MenuCategory,
  MenuItem,
  RestaurantSettings,
  RestaurantTable,
  SpiceLevel,
} from '@/types/domain';
import { calculateCartPricing, formatCurrency } from '@/lib/pricing';

interface PosOrderModalProps {
  open: boolean;
  onClose: () => void;
  table: RestaurantTable;
  categories: MenuCategory[];
  menuItems: MenuItem[];
  settings: RestaurantSettings;
  currencySymbol: string;
  restaurantSlug: string;
  staffId: string;
  onOrderCreated: () => Promise<void>;
  onToast: (msg: string, isError?: boolean) => void;
}

export function PosOrderModal({
  open,
  onClose,
  table,
  categories,
  menuItems,
  settings,
  currencySymbol,
  restaurantSlug,
  staffId,
  onOrderCreated,
  onToast,
}: PosOrderModalProps) {
  const [search, setSearch] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [cart, setCart] = useState<CartItemInput[]>([]);
  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);
  const [variantName, setVariantName] = useState<string | undefined>(undefined);
  const [spiceLevel, setSpiceLevel] = useState<SpiceLevel | undefined>(undefined);
  const [selectedModifiers, setSelectedModifiers] = useState<string[]>([]);
  const [notes, setNotes] = useState<string>('');
  const [qty, setQty] = useState<number>(1);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (selectedCategoryId !== 'all' && item.category_id !== selectedCategoryId) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [menuItems, selectedCategoryId, search]);

  const pricing = useMemo(() => {
    return calculateCartPricing({
      items: cart,
      menuItems,
      deals: [],
      settings,
    });
  }, [cart, menuItems, settings]);

  const totalCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  if (!open) return null;

  const openCustomize = (item: MenuItem) => {
    if (!item.is_available) return;
    const hasOptions =
      item.variants.length > 0 || item.spice_levels.length > 0 || item.modifiers.length > 0;

    if (!hasOptions) {
      addToCart(item, undefined, undefined, [], '', 1);
      return;
    }

    const defaultVar = item.variants.find((v) => v.is_default) ?? item.variants[0];
    setCustomizingItem(item);
    setVariantName(defaultVar?.name);
    setSpiceLevel(item.spice_levels[0]);
    setSelectedModifiers([]);
    setNotes('');
    setQty(1);
  };

  const addToCart = (
    item: MenuItem,
    varName?: string,
    spice?: SpiceLevel,
    modNames: string[] = [],
    itemNotes = '',
    quantity = 1
  ) => {
    const variantObj = item.variants.find((v) => v.name === varName);
    const modSum = item.modifiers
      .filter((m) => modNames.includes(m.name))
      .reduce((s, m) => s + m.price_paise, 0);
    const unitPrice = Math.max(
      0,
      item.price_paise + (variantObj?.price_delta_paise ?? 0) + modSum
    );

    const newEntry: CartItemInput = {
      cart_item_id: `pos_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      menu_item_id: item.id,
      name: item.name,
      variant_name: varName,
      spice_level: spice,
      modifier_names: modNames,
      unit_price_paise: unitPrice,
      quantity,
      notes: itemNotes.trim() || undefined,
      guest_id: 'staff_proxy',
      guest_chip: 'S',
    };

    setCart((prev) => [...prev, newEntry]);
    setCustomizingItem(null);
  };

  const updateCartQty = (cartItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.cart_item_id === cartItemId ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  };

  const handleSendToKitchen = async () => {
    if (cart.length === 0 || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/staff/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          restaurantSlug,
          tableCode: table.code,
          staffId,
          items: cart,
          idempotencyKey: `staff_pos_${table.code}_${Date.now()}_${Math.random()
            .toString(36)
            .slice(2, 6)}`,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        onToast(data.error || 'Failed to send order to kitchen', true);
        setSubmitting(false);
        return;
      }
      onToast(`Order #${data.order.order_number} sent to kitchen for ${table.code}`);
      setCart([]);
      await onOrderCreated();
      onClose();
    } catch {
      onToast('Network error sending order', true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-5xl h-[90vh] bg-[#131316] border border-white/[0.09] rounded-2xl flex flex-col overflow-hidden shadow-2xl">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-white/[0.09] flex items-center justify-between gap-3">
          <div>
            <p className="font-mono-label text-[10px] text-[#FF5A2B]">POS Order Entry</p>
            <h2 className="text-lg font-semibold text-white">
              {table.code} · {table.label}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-[#0B0B0C] border border-white/[0.09] flex items-center justify-center text-zinc-400 hover:text-white"
            aria-label="Close POS Modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Main Split Body */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
          {/* Left: Menu Browser */}
          <div className="flex-1 min-w-0 flex flex-col border-b lg:border-b-0 lg:border-r border-white/[0.09]">
            {/* Search & Categories */}
            <div className="p-4 border-b border-white/[0.09] space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search dishes, drinks, desserts..."
                  className="w-full h-10 pl-10 pr-4 rounded-xl bg-[#0B0B0C] border border-white/[0.09] focus:border-[#FF5A2B] focus:outline-none text-sm text-white placeholder:text-zinc-600"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategoryId('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap border transition-colors ${
                    selectedCategoryId === 'all'
                      ? 'bg-[#FF5A2B] border-[#FF5A2B] text-white'
                      : 'bg-[#0B0B0C] border-white/[0.09] text-zinc-400 hover:text-white'
                  }`}
                >
                  All Items
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategoryId(cat.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap border transition-colors ${
                      selectedCategoryId === cat.id
                        ? 'bg-[#FF5A2B] border-[#FF5A2B] text-white'
                        : 'bg-[#0B0B0C] border-white/[0.09] text-zinc-400 hover:text-white'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Menu Grid or Customizer */}
            <div className="flex-1 overflow-y-auto p-4">
              {customizingItem ? (
                <div className="rounded-2xl bg-[#0B0B0C] border border-white/[0.09] p-4 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="font-mono-label text-[10px] text-[#FF5A2B]">
                        Customize Item
                      </span>
                      <h3 className="text-base font-semibold text-white">{customizingItem.name}</h3>
                      <p className="text-xs text-zinc-400 mt-0.5">{customizingItem.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCustomizingItem(null)}
                      className="text-xs text-zinc-400 hover:text-white px-2.5 py-1 rounded-lg bg-white/5"
                    >
                      Back
                    </button>
                  </div>

                  {customizingItem.variants.length > 0 && (
                    <div>
                      <label className="font-mono-label text-[10px] text-zinc-400 block mb-2">
                        Variant
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {customizingItem.variants.map((v) => {
                          const active = variantName === v.name;
                          return (
                            <button
                              key={v.id}
                              type="button"
                              onClick={() => setVariantName(v.name)}
                              className={`px-3 py-2 rounded-xl border text-xs font-medium transition-colors ${
                                active
                                  ? 'bg-[#FF5A2B]/15 border-[#FF5A2B] text-white'
                                  : 'bg-[#131316] border-white/[0.09] text-zinc-300'
                              }`}
                            >
                              {v.name}
                              {v.price_delta_paise !== 0 && (
                                <span className="ml-1.5 text-zinc-400">
                                  {v.price_delta_paise > 0 ? '+' : ''}
                                  {formatCurrency(v.price_delta_paise, currencySymbol)}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {customizingItem.spice_levels.length > 0 && (
                    <div>
                      <label className="font-mono-label text-[10px] text-zinc-400 block mb-2">
                        Spice Level
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {customizingItem.spice_levels.map((sp) => {
                          const active = spiceLevel === sp;
                          return (
                            <button
                              key={sp}
                              type="button"
                              onClick={() => setSpiceLevel(sp)}
                              className={`px-3 py-2 rounded-xl border text-xs font-medium transition-colors ${
                                active
                                  ? 'bg-[#FF5A2B]/15 border-[#FF5A2B] text-white'
                                  : 'bg-[#131316] border-white/[0.09] text-zinc-300'
                              }`}
                            >
                              {sp}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {customizingItem.modifiers.length > 0 && (
                    <div>
                      <label className="font-mono-label text-[10px] text-zinc-400 block mb-2">
                        Add-ons &amp; Modifiers
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {customizingItem.modifiers.map((m) => {
                          const checked = selectedModifiers.includes(m.name);
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() =>
                                setSelectedModifiers((prev) =>
                                  checked ? prev.filter((x) => x !== m.name) : [...prev, m.name]
                                )
                              }
                              className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs transition-colors ${
                                checked
                                  ? 'bg-[#FF5A2B]/15 border-[#FF5A2B] text-white'
                                  : 'bg-[#131316] border-white/[0.09] text-zinc-300'
                              }`}
                            >
                              <span>{m.name}</span>
                              <span className="text-zinc-400">
                                +{formatCurrency(m.price_paise, currencySymbol)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                    <div className="sm:col-span-2">
                      <label className="font-mono-label text-[10px] text-zinc-400 block mb-1.5">
                        Kitchen Notes
                      </label>
                      <input
                        type="text"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="e.g. No onion, extra crispy"
                        className="w-full h-10 px-3 rounded-xl bg-[#131316] border border-white/[0.09] text-xs text-white focus:border-[#FF5A2B] focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 bg-[#131316] border border-white/[0.09] rounded-xl h-10 px-2">
                      <button
                        type="button"
                        onClick={() => setQty((q) => Math.max(1, q - 1))}
                        className="w-7 h-7 rounded-lg hover:bg-white/10 flex items-center justify-center text-zinc-300"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-sm font-semibold text-white">{qty}</span>
                      <button
                        type="button"
                        onClick={() => setQty((q) => q + 1)}
                        className="w-7 h-7 rounded-lg hover:bg-white/10 flex items-center justify-center text-zinc-300"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      addToCart(
                        customizingItem,
                        variantName,
                        spiceLevel,
                        selectedModifiers,
                        notes,
                        qty
                      )
                    }
                    className="w-full h-11 rounded-xl bg-[#FF5A2B] hover:bg-[#ff6d42] text-white text-sm font-semibold transition-colors"
                  >
                    Add {qty} to Order
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {filteredItems.map((item) => {
                    const dotColor =
                      item.dietary_type === 'veg'
                        ? 'bg-emerald-400'
                        : item.dietary_type === 'jain'
                        ? 'bg-amber-400'
                        : 'bg-red-400';

                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={!item.is_available}
                        onClick={() => openCustomize(item)}
                        className={`text-left p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                          item.is_available
                            ? 'bg-[#0B0B0C] border-white/[0.09] hover:border-[#FF5A2B]/50'
                            : 'bg-[#0B0B0C]/40 border-white/[0.04] opacity-45 cursor-not-allowed'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className={`w-2 h-2 rounded-full shrink-0 ${dotColor}`} />
                            <span className="text-sm font-medium text-white truncate">
                              {item.name}
                            </span>
                          </div>
                          <div className="text-xs text-zinc-400 mt-1">
                            {formatCurrency(item.price_paise, currencySymbol)}
                            {!item.is_available && (
                              <span className="ml-2 font-mono-label text-[9px] text-red-400">
                                86&apos;d
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="w-8 h-8 rounded-lg bg-white/[0.06] flex items-center justify-center text-zinc-300 shrink-0">
                          <Plus className="w-4 h-4" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right: Order Cart Summary */}
          <div className="w-full lg:w-[340px] shrink-0 flex flex-col bg-[#0B0B0C]/70">
            <div className="px-4 py-3 border-b border-white/[0.09] flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <ShoppingBag className="w-4 h-4 text-[#FF5A2B]" />
                Current Ticket
              </div>
              <span className="font-mono-label text-[10px] text-zinc-400">
                {totalCount} {totalCount === 1 ? 'item' : 'items'}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {cart.length === 0 ? (
                <div className="text-center py-10 text-xs text-zinc-500">
                  Tap menu items on the left to add them to {table.code}.
                </div>
              ) : (
                cart.map((c) => (
                  <div
                    key={c.cart_item_id}
                    className="rounded-xl bg-[#131316] border border-white/[0.09] p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-white">{c.name}</div>
                        {(c.variant_name || c.spice_level || c.modifier_names.length > 0) && (
                          <div className="text-[11px] text-zinc-400 mt-0.5">
                            {[c.variant_name, c.spice_level, ...c.modifier_names]
                              .filter(Boolean)
                              .join(' · ')}
                          </div>
                        )}
                        {c.notes && (
                          <div className="text-[11px] text-amber-300/80 mt-0.5">
                            Note: {c.notes}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => updateCartQty(c.cart_item_id, -c.quantity)}
                        className="text-zinc-500 hover:text-red-400 p-1"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between mt-2.5">
                      <div className="inline-flex items-center gap-1.5 bg-[#0B0B0C] border border-white/[0.09] rounded-lg px-1.5 py-0.5">
                        <button
                          type="button"
                          onClick={() => updateCartQty(c.cart_item_id, -1)}
                          className="w-6 h-6 flex items-center justify-center text-zinc-300 hover:text-white"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-xs font-semibold text-white min-w-[16px] text-center">
                          {c.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(c.cart_item_id, 1)}
                          className="w-6 h-6 flex items-center justify-center text-zinc-300 hover:text-white"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="text-xs font-semibold text-white">
                        {formatCurrency(c.unit_price_paise * c.quantity, currencySymbol)}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Totals & Send */}
            <div className="p-4 border-t border-white/[0.09] space-y-3 bg-[#131316]">
              <div className="space-y-1 text-xs">
                <div className="flex justify-between text-zinc-400">
                  <span>Subtotal</span>
                  <span>{formatCurrency(pricing.subtotal_paise, currencySymbol)}</span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Tax &amp; Service</span>
                  <span>
                    {formatCurrency(
                      pricing.tax_paise + pricing.service_charge_paise,
                      currencySymbol
                    )}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-semibold text-white pt-1.5 border-t border-white/[0.07]">
                  <span>Estimated Total</span>
                  <span>{formatCurrency(pricing.total_paise, currencySymbol)}</span>
                </div>
              </div>

              <button
                type="button"
                disabled={cart.length === 0 || submitting}
                onClick={() => void handleSendToKitchen()}
                className="w-full h-11 rounded-xl bg-[#FF5A2B] hover:bg-[#ff6d42] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Sending...' : 'Send to kitchen →'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
