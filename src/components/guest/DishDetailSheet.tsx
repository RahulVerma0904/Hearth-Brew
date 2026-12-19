'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, Check, Flame, Minus, Plus, Sparkles, X } from 'lucide-react';
import { guestMessages, type GuestLocale } from '@/i18n/messages';
import { formatCurrency } from '@/lib/pricing';
import type { CartItemInput, Guest, MenuItem, SpiceLevel } from '@/types/domain';

interface DishDetailSheetProps {
  item: MenuItem | null;
  locale: GuestLocale;
  currencySymbol: string;
  currentGuest: Guest;
  onClose: () => void;
  onAddToCart: (cartItem: CartItemInput) => void;
}

export function DishDetailSheet({
  item,
  locale,
  currencySymbol,
  currentGuest,
  onClose,
  onAddToCart,
}: DishDetailSheetProps) {
  const t = guestMessages[locale];
  const reduceMotion = useReducedMotion();

  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [selectedSpice, setSelectedSpice] = useState<SpiceLevel | undefined>(undefined);
  const [selectedModifierIds, setSelectedModifierIds] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (!item) return;
    const defaultVar = item.variants.find((v) => v.is_default) ?? item.variants[0];
    setSelectedVariantId(defaultVar?.id ?? '');
    setSelectedSpice(item.spice_levels[0]);
    setSelectedModifierIds([]);
    setNotes('');
    setQuantity(1);
  }, [item]);

  const selectedVariant = useMemo(
    () => item?.variants.find((v) => v.id === selectedVariantId),
    [item, selectedVariantId]
  );

  const selectedModifiers = useMemo(
    () => item?.modifiers.filter((m) => selectedModifierIds.includes(m.id)) ?? [],
    [item, selectedModifierIds]
  );

  const unitPricePaise = useMemo(() => {
    if (!item) return 0;
    const variantDelta = selectedVariant?.price_delta_paise ?? 0;
    const modSum = selectedModifiers.reduce((s, m) => s + m.price_paise, 0);
    return Math.max(0, item.price_paise + variantDelta + modSum);
  }, [item, selectedVariant, selectedModifiers]);

  const toggleModifier = (modId: string) => {
    setSelectedModifierIds((prev) =>
      prev.includes(modId) ? prev.filter((id) => id !== modId) : [...prev, modId]
    );
  };

  const handleAdd = () => {
    if (!item) return;
    const soldOut =
      !item.is_available || (item.stock_count !== null && item.stock_count <= 0);
    if (soldOut) return;

    onAddToCart({
      cart_item_id: `ci_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      menu_item_id: item.id,
      name: item.name,
      variant_name: selectedVariant?.name,
      spice_level: selectedSpice,
      modifier_names: selectedModifiers.map((m) => m.name),
      unit_price_paise: unitPricePaise,
      quantity,
      notes: notes.trim() || undefined,
      guest_id: currentGuest.id,
      guest_chip: currentGuest.chip_label,
    });
    onClose();
  };

  const soldOut = item
    ? !item.is_available || (item.stock_count !== null && item.stock_count <= 0)
    : false;

  return (
    <AnimatePresence>
      {item && (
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
            className="relative z-10 w-full max-w-lg max-h-[90vh] bg-[#F6F1E7] text-[#181615] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header Image */}
            <div className="relative h-52 bg-[#EFE8DA] shrink-0">
              {item.image_url && (
                <img
                  src={item.image_url}
                  alt={item.name}
                  className="w-full h-full object-cover"
                />
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close dish details"
                className="absolute top-3 right-3 min-h-[44px] min-w-[44px] rounded-full bg-[#181615]/80 text-white flex items-center justify-center backdrop-blur-sm"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-xl font-bold leading-tight">
                    {locale === 'hi' && item.name_hi ? item.name_hi : item.name}
                  </h2>
                  <span className="text-lg font-bold shrink-0">
                    {formatCurrency(item.price_paise, currencySymbol)}
                  </span>
                </div>
                <p className="text-sm text-[#6B6560] mt-1.5 leading-relaxed">
                  {locale === 'hi' && item.description_hi
                    ? item.description_hi
                    : item.description}
                </p>

                {/* Allergen Chips */}
                {item.allergens.length > 0 && (
                  <div className="mt-3 flex items-center gap-1.5 flex-wrap">
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono-label text-amber-800 mr-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Allergens:
                    </span>
                    {item.allergens.map((allergen) => (
                      <span
                        key={allergen}
                        className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-900 border border-amber-600/20"
                      >
                        {allergen}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Portion Size / Variants */}
              {item.variants.length > 0 && (
                <div>
                  <h3 className="text-xs font-mono-label text-[#6B6560] mb-2">
                    Portion Size
                  </h3>
                  <div className="grid grid-cols-2 gap-2.5">
                    {item.variants.map((variant) => {
                      const active = variant.id === selectedVariantId;
                      return (
                        <button
                          key={variant.id}
                          type="button"
                          onClick={() => setSelectedVariantId(variant.id)}
                          className={`min-h-[48px] px-3.5 py-2.5 rounded-2xl border text-left transition flex items-center justify-between ${
                            active
                              ? 'bg-[#181615] text-[#F6F1E7] border-[#181615]'
                              : 'bg-white text-[#181615] border-[#181615]/12 hover:border-[#181615]/30'
                          }`}
                        >
                          <span className="text-sm font-bold">{variant.name}</span>
                          <span className="text-xs font-semibold opacity-85">
                            {variant.price_delta_paise === 0
                              ? 'Included'
                              : variant.price_delta_paise > 0
                                ? `+${formatCurrency(variant.price_delta_paise, currencySymbol)}`
                                : formatCurrency(variant.price_delta_paise, currencySymbol)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Spice Level */}
              {item.spice_levels.length > 0 && (
                <div>
                  <h3 className="text-xs font-mono-label text-[#6B6560] mb-2">
                    Spice Level
                  </h3>
                  <div className="flex items-center gap-2 flex-wrap">
                    {item.spice_levels.map((level) => {
                      const active = selectedSpice === level;
                      return (
                        <button
                          key={level}
                          type="button"
                          onClick={() => setSelectedSpice(level)}
                          className={`min-h-[44px] px-4 rounded-2xl border text-xs font-bold flex items-center gap-1.5 transition ${
                            active
                              ? 'text-white border-transparent shadow-sm'
                              : 'bg-white text-[#181615] border-[#181615]/12'
                          }`}
                          style={
                            active
                              ? { backgroundColor: 'var(--brand-accent, #FF5A2B)' }
                              : undefined
                          }
                        >
                          <Flame className="w-3.5 h-3.5" />
                          <span>{level}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Add-ons & Combos */}
              {item.modifiers.length > 0 && (
                <div>
                  <h3 className="text-xs font-mono-label text-[#6B6560] mb-2">
                    Add-ons & Combos
                  </h3>
                  <div className="space-y-2">
                    {item.modifiers.map((mod) => {
                      const checked = selectedModifierIds.includes(mod.id);
                      return (
                        <button
                          key={mod.id}
                          type="button"
                          onClick={() => toggleModifier(mod.id)}
                          className={`w-full min-h-[48px] px-3.5 py-2.5 rounded-2xl border flex items-center justify-between gap-3 transition ${
                            checked
                              ? 'bg-white border-[#181615] ring-1 ring-[#181615]'
                              : 'bg-white/80 border-[#181615]/12 hover:bg-white'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-5 h-5 rounded-md flex items-center justify-center border shrink-0 ${
                                checked
                                  ? 'text-white border-transparent'
                                  : 'border-[#181615]/30'
                              }`}
                              style={
                                checked
                                  ? { backgroundColor: 'var(--brand-accent, #FF5A2B)' }
                                  : undefined
                              }
                            >
                              {checked && <Check className="w-3.5 h-3.5" />}
                            </span>
                            <span className="text-sm font-semibold text-[#181615] truncate">
                              {mod.name}
                            </span>
                            {mod.is_combo && (
                              <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-900 shrink-0">
                                <Sparkles className="w-3 h-3" />
                                Combo
                              </span>
                            )}
                          </div>
                          <span className="text-xs font-bold text-[#181615] shrink-0">
                            +{formatCurrency(mod.price_paise, currencySymbol)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Special Instructions */}
              <div>
                <label
                  htmlFor="dish-notes"
                  className="block text-xs font-mono-label text-[#6B6560] mb-2"
                >
                  Special Instructions
                </label>
                <textarea
                  id="dish-notes"
                  rows={2}
                  maxLength={240}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Less oil, extra butter, no onions..."
                  className="w-full rounded-2xl bg-white border border-[#181615]/12 p-3 text-sm text-[#181615] placeholder:text-[#6B6560] focus:outline-none focus:border-[#181615]/40"
                />
              </div>
            </div>

            {/* Footer Stepper + Add CTA */}
            <div className="p-4 bg-white border-t border-[#181615]/10 flex items-center gap-3">
              <div className="flex items-center bg-[#F6F1E7] rounded-2xl border border-[#181615]/12 p-1">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#181615] hover:bg-white transition"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-8 text-center font-bold text-sm">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(50, q + 1))}
                  aria-label="Increase quantity"
                  className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#181615] hover:bg-white transition"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={soldOut}
                onClick={handleAdd}
                className="flex-1 min-h-[48px] px-4 rounded-2xl text-white font-bold text-sm shadow-md disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] transition flex items-center justify-center gap-2"
                style={{ backgroundColor: 'var(--brand-accent, #FF5A2B)' }}
              >
                <span>
                  {soldOut
                    ? t.soldOut
                    : `${t.addToOrder} ${formatCurrency(
                        unitPricePaise * quantity,
                        currencySymbol
                      )}`}
                </span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
