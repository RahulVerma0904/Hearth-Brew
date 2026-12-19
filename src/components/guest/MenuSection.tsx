'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Plus, Sparkles, Tag, Utensils } from 'lucide-react';
import { guestMessages, type GuestLocale } from '@/i18n/messages';
import { formatCurrency } from '@/lib/pricing';
import type { Deal, DietaryType, MenuCategory, MenuItem } from '@/types/domain';

interface MenuSectionProps {
  categories: MenuCategory[];
  menuItems: MenuItem[];
  deals: Deal[];
  locale: GuestLocale;
  currencySymbol: string;
  searchQuery: string;
  onSelectItem: (item: MenuItem) => void;
  onQuickAdd: (item: MenuItem) => void;
}

type DietaryFilter = 'all' | DietaryType;

function DietaryDot({ type }: { type: DietaryType }) {
  if (type === 'veg') {
    return (
      <span
        className="inline-flex items-center justify-center w-4 h-4 rounded-[4px] border-[1.5px] border-emerald-700 shrink-0"
        title="Veg"
      >
        <span className="w-2 h-2 rounded-full bg-emerald-700" />
      </span>
    );
  }
  if (type === 'jain') {
    return (
      <span
        className="inline-flex items-center justify-center w-4 h-4 rounded-[4px] border-[1.5px] border-amber-600 shrink-0"
        title="Jain"
      >
        <span className="w-2 h-2 rounded-full bg-amber-600" />
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center justify-center w-4 h-4 rounded-[4px] border-[1.5px] border-rose-700 shrink-0"
      title="Non-Veg"
    >
      <span className="w-2 h-2 rounded-full bg-rose-700" />
    </span>
  );
}

export function MenuSection({
  categories,
  menuItems,
  deals,
  locale,
  currencySymbol,
  searchQuery,
  onSelectItem,
  onQuickAdd,
}: MenuSectionProps) {
  const t = guestMessages[locale];
  const [dietary, setDietary] = useState<DietaryFilter>('all');
  const [activeCategoryId, setActiveCategoryId] = useState<string>(
    categories[0]?.id ?? ''
  );
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const isScrollingToRef = useRef(false);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (dietary !== 'all' && item.dietary_type !== dietary) return false;
      if (q) {
        const hay = `${item.name} ${item.name_hi} ${item.description} ${item.description_hi}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [menuItems, dietary, searchQuery]);

  const groupedCategories = useMemo(() => {
    return categories
      .map((cat) => ({
        category: cat,
        items: filteredItems.filter((i) => i.category_id === cat.id),
      }))
      .filter((g) => g.items.length > 0);
  }, [categories, filteredItems]);

  // Keep activeCategoryId valid when categories change
  useEffect(() => {
    if (groupedCategories.length > 0 && !groupedCategories.some((g) => g.category.id === activeCategoryId)) {
      setActiveCategoryId(groupedCategories[0].category.id);
    }
  }, [groupedCategories, activeCategoryId]);

  // Scroll-spy using IntersectionObserver
  useEffect(() => {
    if (groupedCategories.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (isScrollingToRef.current) return;
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          const catId = visible[0].target.getAttribute('data-category-id');
          if (catId) setActiveCategoryId(catId);
        }
      },
      {
        rootMargin: '-130px 0px -60% 0px',
        threshold: 0.05,
      }
    );

    for (const g of groupedCategories) {
      const el = sectionRefs.current[g.category.id];
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [groupedCategories]);

  const scrollToCategory = (categoryId: string) => {
    setActiveCategoryId(categoryId);
    const el = sectionRefs.current[categoryId];
    if (!el) return;
    isScrollingToRef.current = true;
    const y = el.getBoundingClientRect().top + window.scrollY - 122;
    window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    setTimeout(() => {
      isScrollingToRef.current = false;
    }, 500);
  };

  const activeDeals = deals.filter((d) => d.is_active);

  return (
    <div>
      {/* Deals & Offers Banner */}
      {activeDeals.length > 0 && (
        <section className="px-4 pt-3 pb-1">
          <div className="flex items-center gap-1.5 mb-2">
            <Tag className="w-3.5 h-3.5" style={{ color: 'var(--brand-accent, #FF5A2B)' }} />
            <h2 className="text-xs font-mono-label text-[#6B6560]">{t.dealsTitle}</h2>
          </div>
          <div className="flex gap-2.5 overflow-x-auto pb-2 snap-x">
            {activeDeals.map((deal) => (
              <div
                key={deal.id}
                className="snap-start shrink-0 min-w-[230px] max-w-[270px] rounded-2xl p-3 bg-white border border-[#181615]/10 shadow-sm flex items-start gap-2.5"
              >
                <div
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: 'var(--brand-accent, #FF5A2B)' }}
                >
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#181615] leading-snug">
                    {deal.title}
                  </p>
                  <p className="text-[11px] text-[#6B6560] mt-0.5 line-clamp-2">
                    {deal.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Sticky Category Tabs + Dietary Pills */}
      <div className="sticky top-0 z-20 bg-[#F6F1E7]/95 backdrop-blur-md border-b border-[#181615]/10 px-4 py-2.5 space-y-2">
        {/* Category Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {groupedCategories.map(({ category }) => {
            const isActive = category.id === activeCategoryId;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => scrollToCategory(category.id)}
                className={`min-h-[44px] px-4 rounded-full text-xs font-bold whitespace-nowrap transition shrink-0 ${
                  isActive
                    ? 'bg-[#181615] text-[#F6F1E7] shadow-sm'
                    : 'bg-white text-[#181615] border border-[#181615]/12 hover:border-[#181615]/30'
                }`}
              >
                {locale === 'hi' && category.name_hi ? category.name_hi : category.name}
              </button>
            );
          })}
        </div>

        {/* Dietary Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'all', label: t.all },
              { id: 'veg', label: t.veg },
              { id: 'non_veg', label: t.nonVeg },
              { id: 'jain', label: t.jain },
            ] as const
          ).map((pill) => {
            const active = dietary === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => setDietary(pill.id)}
                className={`min-h-[44px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition border shrink-0 ${
                  active
                    ? 'text-white border-transparent shadow-sm'
                    : 'bg-white/80 text-[#181615] border-[#181615]/12 hover:bg-white'
                }`}
                style={
                  active
                    ? { backgroundColor: 'var(--brand-accent, #FF5A2B)' }
                    : undefined
                }
              >
                {pill.id !== 'all' && <DietaryDot type={pill.id} />}
                <span>{pill.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Dish List by Category */}
      <div className="px-4 pt-3 pb-8 space-y-6">
        {groupedCategories.length === 0 ? (
          <div className="py-12 text-center bg-white rounded-3xl border border-[#181615]/10 p-6">
            <Utensils className="w-8 h-8 text-[#6B6560] mx-auto mb-2" />
            <p className="text-sm font-semibold text-[#181615]">
              No dishes match your filter
            </p>
            <p className="text-xs text-[#6B6560] mt-1">
              Try clearing your search or switching dietary filters.
            </p>
          </div>
        ) : (
          groupedCategories.map(({ category, items }) => (
            <section
              key={category.id}
              data-category-id={category.id}
              ref={(el) => {
                sectionRefs.current[category.id] = el;
              }}
            >
              <div className="flex items-baseline justify-between mb-3">
                <h2 className="text-base font-bold text-[#181615]">
                  {locale === 'hi' && category.name_hi ? category.name_hi : category.name}
                </h2>
                <span className="text-[11px] font-mono-label text-[#6B6560]">
                  {items.length} {items.length === 1 ? 'ITEM' : 'ITEMS'}
                </span>
              </div>

              <div className="space-y-3">
                {items.map((item) => {
                  const soldOut =
                    !item.is_available ||
                    (item.stock_count !== null && item.stock_count <= 0);
                  const displayName =
                    locale === 'hi' && item.name_hi ? item.name_hi : item.name;
                  const displayDesc =
                    locale === 'hi' && item.description_hi
                      ? item.description_hi
                      : item.description;

                  return (
                    <article
                      key={item.id}
                      onClick={() => onSelectItem(item)}
                      className={`bg-white rounded-3xl p-3.5 border border-[#181615]/10 shadow-sm flex gap-3.5 cursor-pointer transition hover:border-[#181615]/25 ${
                        soldOut ? 'opacity-65' : ''
                      }`}
                    >
                      {/* Left Info */}
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap mb-1">
                            <DietaryDot type={item.dietary_type} />
                            {item.tags.includes('bestseller') && (
                              <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-900">
                                <Flame className="w-3 h-3 text-amber-600" />
                                {t.bestseller}
                              </span>
                            )}
                            {item.tags.includes('chefs_pick') && (
                              <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/12 text-purple-900">
                                <Sparkles className="w-3 h-3 text-purple-600" />
                                {t.chefsPick}
                              </span>
                            )}
                          </div>

                          <h3 className="font-bold text-[15px] text-[#181615] leading-snug">
                            {displayName}
                          </h3>
                          <p className="text-xs text-[#6B6560] mt-1 line-clamp-2 leading-relaxed">
                            {displayDesc}
                          </p>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-[#181615]">
                              {formatCurrency(item.price_paise, currencySymbol)}
                            </span>
                            {item.stock_count !== null &&
                              item.stock_count > 0 &&
                              item.stock_count <= 5 && (
                                <span className="text-[10px] font-semibold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                                  Only {item.stock_count} left
                                </span>
                              )}
                          </div>
                        </div>
                      </div>

                      {/* Right Photo + Quick Add */}
                      <div className="relative w-28 h-28 shrink-0">
                        <div className="w-full h-full rounded-2xl overflow-hidden bg-[#EFE8DA] border border-[#181615]/8">
                          {item.image_url ? (
                            <img
                              src={item.image_url}
                              alt={displayName}
                              className="w-full h-full object-cover"
                              loading="lazy"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[#6B6560]">
                              <Utensils className="w-6 h-6" />
                            </div>
                          )}
                        </div>

                        {soldOut ? (
                          <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-xl bg-[#181615] text-[#F6F1E7] text-[10px] font-bold whitespace-nowrap shadow">
                            {t.soldOut}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onQuickAdd(item);
                            }}
                            aria-label={`Quick add ${displayName}`}
                            className="absolute -bottom-2 left-1/2 -translate-x-1/2 min-h-[44px] min-w-[76px] px-3 rounded-xl text-white text-xs font-bold shadow-md flex items-center justify-center gap-1 active:scale-95 transition"
                            style={{ backgroundColor: 'var(--brand-accent, #FF5A2B)' }}
                          >
                            <Plus className="w-4 h-4" />
                            <span>ADD</span>
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))
        )}
      </div>
    </div>
  );
}
