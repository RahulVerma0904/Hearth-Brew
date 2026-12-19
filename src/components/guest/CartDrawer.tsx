'use client';

import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { guestMessages, type GuestLocale } from '@/i18n/messages';
import { calculateCartPricing, formatCurrency } from '@/lib/pricing';
import type {
  CartItemInput,
  Coupon,
  Deal,
  MenuItem,
  RestaurantSettings,
} from '@/types/domain';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  locale: GuestLocale;
  currencySymbol: string;
  items: CartItemInput[];
  menuItems: MenuItem[];
  deals: Deal[];
  settings: RestaurantSettings;
  couponCode: string;
  tipPaise: number;
  onUpdateQuantity: (cartItemId: string, delta: number) => void;
  onRemoveItem: (cartItemId: string) => void;
  onSetCouponCode: (code: string) => void;
  onSetTipPaise: (tipPaise: number) => void;
  onSendOrder: () => Promise<{ ok: boolean; error?: string; queued?: boolean }>;
}

const KNOWN_PREVIEW_COUPONS: Record<string, Coupon> = {
  ZAIKA10: {
    id: 'coup_z_welcome',
    restaurant_id: 'preview',
    code: 'ZAIKA10',
    discount_type: 'percent',
    value: 10,
    min_order_paise: 25000,
    max_uses: 500,
    used_count: 12,
    expires_at: null,
    is_active: true,
  },
};

const TIP_OPTIONS_PAISE = [0, 2000, 5000, 10000];

export function CartDrawer({
  open,
  onClose,
  locale,
  currencySymbol,
  items,
  menuItems,
  deals,
  settings,
  couponCode,
  tipPaise,
  onUpdateQuantity,
  onRemoveItem,
  onSetCouponCode,
  onSetTipPaise,
  onSendOrder,
}: CartDrawerProps) {
  const t = guestMessages[locale];
  const reduceMotion = useReducedMotion();
  const [couponInput, setCouponInput] = useState(couponCode);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const normalizedCoupon = couponCode.trim().toUpperCase();
  const previewCoupon = normalizedCoupon ? KNOWN_PREVIEW_COUPONS[normalizedCoupon] ?? null : null;

  const pricing = useMemo(
    () =>
      calculateCartPricing({
        items,
        menuItems,
        deals,
        coupon: previewCoupon,
        couponCode: previewCoupon ? couponCode : undefined,
        settings,
        tipPaise,
      }),
    [items, menuItems, deals, previewCoupon, couponCode, settings, tipPaise]
  );

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    onSetCouponCode(couponInput.trim().toUpperCase());
  };

  const handleSubmitOrder = async () => {
    if (items.length === 0 || submitting) return;
    setSubmitting(true);
    setSubmitError(null);
    const res = await onSendOrder();
    setSubmitting(false);
    if (res.ok) {
      onClose();
    } else if (res.error) {
      setSubmitError(res.error);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
          />

          <motion.div
            initial={reduceMotion ? { opacity: 0 } : { y: '100%' }}
            animate={reduceMotion ? { opacity: 1 } : { y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            className="relative z-10 w-full max-w-lg max-h-[92vh] bg-[#F6F1E7] text-[#181615] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 py-4 bg-white border-b border-[#181615]/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag
                  className="w-5 h-5"
                  style={{ color: 'var(--brand-accent, #FF5A2B)' }}
                />
                <h2 className="text-lg font-bold">Your Cart</h2>
                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-[#F6F1E7] text-[#181615]">
                  {items.reduce((s, i) => s + i.quantity, 0)}
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close cart"
                className="min-h-[44px] min-w-[44px] rounded-full bg-[#F6F1E7] flex items-center justify-center text-[#181615]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {items.length === 0 ? (
                <div className="py-12 text-center bg-white rounded-3xl border border-[#181615]/10 p-6">
                  <ShoppingBag className="w-10 h-10 text-[#6B6560] mx-auto mb-2" />
                  <p className="font-bold text-sm">Your cart is empty</p>
                  <p className="text-xs text-[#6B6560] mt-1">
                    Add delicious dishes from the menu to start your round.
                  </p>
                </div>
              ) : (
                <>
                  {/* Error banner */}
                  {submitError && (
                    <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 flex items-start gap-2.5 text-xs">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                      <div>
                        <p className="font-bold">Could not place order</p>
                        <p className="mt-0.5">{submitError}</p>
                      </div>
                    </div>
                  )}

                  {/* Cart Items */}
                  <div className="space-y-2.5">
                    {items.map((item) => (
                      <div
                        key={item.cart_item_id}
                        className="bg-white rounded-2xl p-3.5 border border-[#181615]/10 shadow-sm flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-5 h-5 rounded-full text-[10px] font-bold text-white flex items-center justify-center shrink-0"
                              style={{ backgroundColor: 'var(--brand-accent, #FF5A2B)' }}
                              title={`Added by Guest ${item.guest_chip}`}
                            >
                              {item.guest_chip}
                            </span>
                            <h3 className="font-bold text-sm truncate">{item.name}</h3>
                          </div>

                          <div className="mt-1 text-xs text-[#6B6560] space-y-0.5">
                            {(item.variant_name || item.spice_level) && (
                              <p>
                                {[item.variant_name, item.spice_level]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </p>
                            )}
                            {item.modifier_names.length > 0 && (
                              <p>+ {item.modifier_names.join(', ')}</p>
                            )}
                            {item.notes && (
                              <p className="italic text-[#181615]/75">
                                &ldquo;{item.notes}&rdquo;
                              </p>
                            )}
                          </div>

                          <p className="mt-2 font-bold text-sm">
                            {formatCurrency(
                              item.unit_price_paise * item.quantity,
                              currencySymbol
                            )}
                          </p>
                        </div>

                        <div className="flex flex-col items-end gap-2 shrink-0">
                          <div className="flex items-center bg-[#F6F1E7] rounded-xl border border-[#181615]/12 p-0.5">
                            <button
                              type="button"
                              onClick={() => onUpdateQuantity(item.cart_item_id, -1)}
                              aria-label="Decrease quantity"
                              className="min-h-[44px] min-w-[38px] flex items-center justify-center text-[#181615]"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-6 text-center text-xs font-bold">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQuantity(item.cart_item_id, 1)}
                              aria-label="Increase quantity"
                              className="min-h-[44px] min-w-[38px] flex items-center justify-center text-[#181615]"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.cart_item_id)}
                            aria-label={`Remove ${item.name}`}
                            className="text-[11px] text-[#6B6560] hover:text-rose-600 flex items-center gap-1 py-1 px-2"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Coupon Code */}
                  <div className="bg-white rounded-2xl p-3.5 border border-[#181615]/10">
                    <form onSubmit={handleApplyCoupon} className="flex gap-2">
                      <div className="relative flex-1">
                        <Tag className="w-4 h-4 text-[#6B6560] absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={couponInput}
                          onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                          placeholder="Promo code (try ZAIKA10)"
                          className="w-full min-h-[44px] pl-9 pr-3 rounded-xl bg-[#F6F1E7] border border-[#181615]/12 text-xs font-bold uppercase placeholder:normal-case placeholder:font-normal focus:outline-none focus:border-[#181615]/40"
                        />
                      </div>
                      <button
                        type="submit"
                        className="min-h-[44px] px-4 rounded-xl bg-[#181615] text-[#F6F1E7] text-xs font-bold shrink-0"
                      >
                        Apply
                      </button>
                    </form>
                    {!couponCode && (
                      <button
                        type="button"
                        onClick={() => {
                          setCouponInput('ZAIKA10');
                          onSetCouponCode('ZAIKA10');
                        }}
                        className="mt-2 text-[11px] font-semibold inline-flex items-center gap-1 hover:underline"
                        style={{ color: 'var(--brand-accent, #FF5A2B)' }}
                      >
                        <Sparkles className="w-3 h-3" />
                        Tap to apply ZAIKA10 (10% off orders ₹250+)
                      </button>
                    )}
                    {couponCode && pricing.coupon_error && (
                      <p className="mt-1.5 text-xs text-rose-600 font-medium">
                        {pricing.coupon_error}
                      </p>
                    )}
                    {couponCode && !pricing.coupon_error && pricing.coupon_discount_paise > 0 && (
                      <p className="mt-1.5 text-xs text-emerald-700 font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Coupon {couponCode} applied! Saving{' '}
                        {formatCurrency(pricing.coupon_discount_paise, currencySymbol)}
                      </p>
                    )}
                  </div>

                  {/* Tip Selector */}
                  <div className="bg-white rounded-2xl p-3.5 border border-[#181615]/10">
                    <p className="text-xs font-mono-label text-[#6B6560] mb-2">
                      Add a Tip for Staff (Optional)
                    </p>
                    <div className="grid grid-cols-4 gap-2">
                      {TIP_OPTIONS_PAISE.map((amt) => {
                        const active = tipPaise === amt;
                        return (
                          <button
                            key={amt}
                            type="button"
                            onClick={() => onSetTipPaise(amt)}
                            className={`min-h-[44px] rounded-xl text-xs font-bold border transition ${
                              active
                                ? 'text-white border-transparent'
                                : 'bg-[#F6F1E7] text-[#181615] border-[#181615]/12'
                            }`}
                            style={
                              active
                                ? { backgroundColor: 'var(--brand-accent, #FF5A2B)' }
                                : undefined
                            }
                          >
                            {amt === 0 ? 'None' : formatCurrency(amt, currencySymbol)}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Bill Breakdown */}
                  <div className="bg-white rounded-2xl p-4 border border-[#181615]/10 space-y-2 text-xs">
                    <div className="flex justify-between text-[#6B6560]">
                      <span>Item Subtotal</span>
                      <span className="font-semibold text-[#181615]">
                        {formatCurrency(pricing.subtotal_paise, currencySymbol)}
                      </span>
                    </div>

                    {pricing.deal_discount_paise > 0 && (
                      <div className="flex justify-between text-emerald-700 font-semibold">
                        <span>
                          Deals ({pricing.applied_deals.join(', ')})
                        </span>
                        <span>
                          -{formatCurrency(pricing.deal_discount_paise, currencySymbol)}
                        </span>
                      </div>
                    )}

                    {pricing.coupon_discount_paise > 0 && (
                      <div className="flex justify-between text-emerald-700 font-semibold">
                        <span>Coupon ({couponCode})</span>
                        <span>
                          -{formatCurrency(pricing.coupon_discount_paise, currencySymbol)}
                        </span>
                      </div>
                    )}

                    <div className="flex justify-between text-[#6B6560]">
                      <span>GST ({settings.tax_rate_pct}%)</span>
                      <span className="font-semibold text-[#181615]">
                        {formatCurrency(pricing.tax_paise, currencySymbol)}
                      </span>
                    </div>

                    <div className="flex justify-between text-[#6B6560]">
                      <span>Service Charge ({settings.service_charge_pct}%)</span>
                      <span className="font-semibold text-[#181615]">
                        {formatCurrency(pricing.service_charge_paise, currencySymbol)}
                      </span>
                    </div>

                    {pricing.tip_paise > 0 && (
                      <div className="flex justify-between text-[#6B6560]">
                        <span>Staff Tip</span>
                        <span className="font-semibold text-[#181615]">
                          {formatCurrency(pricing.tip_paise, currencySymbol)}
                        </span>
                      </div>
                    )}

                    <div className="pt-2 border-t border-[#181615]/10 flex justify-between text-sm font-bold text-[#181615]">
                      <span>Round Total</span>
                      <span>{formatCurrency(pricing.total_paise, currencySymbol)}</span>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Footer Send Order */}
            {items.length > 0 && (
              <div className="p-4 bg-white border-t border-[#181615]/10">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSubmitOrder}
                  className="w-full min-h-[50px] px-5 rounded-2xl text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 disabled:opacity-60 active:scale-[0.99] transition"
                  style={{ backgroundColor: 'var(--brand-accent, #FF5A2B)' }}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Sending to kitchen...</span>
                    </>
                  ) : (
                    <>
                      <span>{t.sendOrder}</span>
                      <span>·</span>
                      <span>{formatCurrency(pricing.total_paise, currencySymbol)}</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
