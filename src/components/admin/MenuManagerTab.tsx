'use client';

import { useState } from 'react';
import { Plus, Download, Loader2, CheckCircle2, XCircle, Trash2, FolderPlus } from 'lucide-react';
import { formatCurrency } from '@/lib/pricing';
import type { DietaryType } from '@/types/domain';
import { AdminDashboardData, downloadCsv } from './types';

interface MenuManagerTabProps {
  data: AdminDashboardData;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function MenuManagerTab({ data, onRefresh, onToast }: MenuManagerTabProps) {
  const { restaurant, categories, stations, menuItems } = data;
  const sym = restaurant.currency_symbol || '₹';

  const [showAddForm, setShowAddForm] = useState(false);
  const [showCatForm, setShowCatForm] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [catName, setCatName] = useState('');
  const [catNameHi, setCatNameHi] = useState('');
  const [catSla, setCatSla] = useState('12');

  const [name, setName] = useState('');
  const [nameHi, setNameHi] = useState('');
  const [priceRupees, setPriceRupees] = useState('299');
  const [categoryId, setCategoryId] = useState(categories[0]?.id || '');
  const [stationId, setStationId] = useState(stations[0]?.id || '');
  const [dietaryType, setDietaryType] = useState<DietaryType>('veg');
  const [allergensText, setAllergensText] = useState('');
  const [stockCount, setStockCount] = useState('');
  const [description, setDescription] = useState('');

  const stationMap = new Map(stations.map((s) => [s.id, s.name]));
  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  const handleToggle = async (itemId: string, nextAvailable: boolean) => {
    setTogglingId(itemId);
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'toggle_availability',
          restaurantSlug: restaurant.slug,
          itemId,
          is_available: nextAvailable,
        }),
      });
      if (!res.ok) throw new Error('Failed to toggle availability');
      await onRefresh();
      onToast(nextAvailable ? 'Dish marked Available' : 'Dish marked Sold Out');
    } catch {
      onToast('Could not update availability');
    } finally {
      setTogglingId(null);
    }
  };

  const handleAddDish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      const allergens = allergensText
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean);
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add_menu_item',
          restaurantSlug: restaurant.slug,
          name: name.trim(),
          name_hi: nameHi.trim() || name.trim(),
          price_rupees: Number(priceRupees) || 200,
          category_id: categoryId || categories[0]?.id,
          station_id: stationId || stations[0]?.id,
          dietary_type: dietaryType,
          allergens,
          stock_count: stockCount ? Number(stockCount) : null,
          description: description.trim() || 'Chef special preparation.',
        }),
      });
      if (!res.ok) throw new Error('Failed to add dish');
      setName('');
      setNameHi('');
      setPriceRupees('299');
      setAllergensText('');
      setStockCount('');
      setDescription('');
      setShowAddForm(false);
      await onRefresh();
      onToast('New dish added to live menu');
    } catch {
      onToast('Failed to add dish');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteDish = async (itemId: string, itemName: string) => {
    setDeletingId(itemId);
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'delete_menu_item',
          restaurantSlug: restaurant.slug,
          itemId,
        }),
      });
      if (!res.ok) throw new Error('Failed to remove dish');
      await onRefresh();
      onToast(`Removed "${itemName}" from menu`);
    } catch {
      onToast('Could not remove dish');
    } finally {
      setDeletingId(null);
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add_category',
          restaurantSlug: restaurant.slug,
          name: catName.trim(),
          name_hi: catNameHi.trim() || catName.trim(),
          sla_minutes: Number(catSla) || 12,
        }),
      });
      if (!res.ok) throw new Error('Failed');
      setCatName('');
      setCatNameHi('');
      setCatSla('12');
      setShowCatForm(false);
      await onRefresh();
      onToast('Category added');
    } catch {
      onToast('Failed to add category');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteCategory = async (catId: string, categoryTitle: string) => {
    setDeletingId(catId);
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'delete_category',
          restaurantSlug: restaurant.slug,
          categoryId: catId,
        }),
      });
      if (!res.ok) throw new Error('Failed');
      await onRefresh();
      onToast(`Removed category "${categoryTitle}"`);
    } catch {
      onToast('Could not remove category');
    } finally {
      setDeletingId(null);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'ID',
      'Name',
      'Hindi Name',
      'Category',
      'Station',
      'Dietary',
      'Price (INR)',
      'Available',
      'Stock',
      'Allergens',
    ];
    const rows = menuItems.map((m) => [
      m.id,
      m.name,
      m.name_hi,
      categoryMap.get(m.category_id) || m.category_id,
      stationMap.get(m.station_id) || m.station_id,
      m.dietary_type,
      (m.price_paise / 100).toFixed(2),
      m.is_available ? 'Yes' : 'Sold Out',
      m.stock_count === null ? 'Unlimited' : m.stock_count,
      m.allergens.join('; '),
    ]);
    downloadCsv(`${restaurant.slug}-menu.csv`, headers, rows);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono-label text-[11px] text-zinc-400">
            {menuItems.length} Dishes · {categories.length} Categories
          </p>
          <h2 className="text-xl font-semibold text-white">Live Menu Manager</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#131316] px-4 py-2.5 text-sm font-medium text-white transition hover:border-white/25"
          >
            <Download className="h-4 w-4 text-zinc-400" />
            Export Menu CSV
          </button>
          <button
            type="button"
            onClick={() => setShowCatForm((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#131316] px-4 py-2.5 text-sm font-medium text-white transition hover:border-white/25"
          >
            <FolderPlus className="h-4 w-4 text-[#FF5A2B]" />
            {showCatForm ? 'Close Category' : 'Add Category'}
          </button>
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#FF5A2B] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#ff6d42]"
          >
            <Plus className="h-4 w-4" />
            {showAddForm ? 'Close Form' : 'Add Dish'}
          </button>
        </div>
      </div>

      {showCatForm && (
        <form
          onSubmit={handleAddCategory}
          className="rounded-2xl border border-white/15 bg-[#131316] p-5 space-y-4"
        >
          <h3 className="text-base font-semibold text-white">Add Menu Category</h3>
          <div className="grid gap-4 sm:grid-cols-3">
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Category Name (e.g. Desserts)"
              className="rounded-xl border border-white/10 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#FF5A2B] focus:outline-none"
            />
            <input
              type="text"
              value={catNameHi}
              onChange={(e) => setCatNameHi(e.target.value)}
              placeholder="Hindi Name (optional)"
              className="rounded-xl border border-white/10 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#FF5A2B] focus:outline-none"
            />
            <input
              type="number"
              min="1"
              value={catSla}
              onChange={(e) => setCatSla(e.target.value)}
              placeholder="Prep SLA (mins)"
              className="rounded-xl border border-white/10 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#FF5A2B] focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCatForm(false)}
              className="rounded-xl border border-white/10 px-4 py-2 text-sm text-zinc-300 hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#FF5A2B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#ff6d42] disabled:opacity-50"
            >
              Save Category
            </button>
          </div>
        </form>
      )}

      {showAddForm && (
        <form
          onSubmit={handleAddDish}
          className="rounded-2xl border border-[#FF5A2B]/30 bg-[#131316] p-6 space-y-4"
        >
          <h3 className="text-base font-semibold text-white">Add New Dish</h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="font-mono-label mb-1.5 block text-[11px] text-zinc-400">
                Dish Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Paneer Tikka Masala"
                className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#FF5A2B] focus:outline-none"
              />
            </div>
            <div>
              <label className="font-mono-label mb-1.5 block text-[11px] text-zinc-400">
                Hindi Name
              </label>
              <input
                type="text"
                value={nameHi}
                onChange={(e) => setNameHi(e.target.value)}
                placeholder="पनीर टिक्का मसाला"
                className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#FF5A2B] focus:outline-none"
              />
            </div>
            <div>
              <label className="font-mono-label mb-1.5 block text-[11px] text-zinc-400">
                Price (₹) *
              </label>
              <input
                type="number"
                required
                min="1"
                value={priceRupees}
                onChange={(e) => setPriceRupees(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white focus:border-[#FF5A2B] focus:outline-none"
              />
            </div>
            <div>
              <label className="font-mono-label mb-1.5 block text-[11px] text-zinc-400">
                Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white focus:border-[#FF5A2B] focus:outline-none"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-mono-label mb-1.5 block text-[11px] text-zinc-400">
                Kitchen Station
              </label>
              <select
                value={stationId}
                onChange={(e) => setStationId(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white focus:border-[#FF5A2B] focus:outline-none"
              >
                {stations.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-mono-label mb-1.5 block text-[11px] text-zinc-400">
                Dietary Type
              </label>
              <select
                value={dietaryType}
                onChange={(e) => setDietaryType(e.target.value as DietaryType)}
                className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white focus:border-[#FF5A2B] focus:outline-none"
              >
                <option value="veg">Veg</option>
                <option value="non_veg">Non-Veg</option>
                <option value="jain">Jain</option>
              </select>
            </div>
            <div>
              <label className="font-mono-label mb-1.5 block text-[11px] text-zinc-400">
                Allergens (comma-separated)
              </label>
              <input
                type="text"
                value={allergensText}
                onChange={(e) => setAllergensText(e.target.value)}
                placeholder="Dairy, Nuts"
                className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#FF5A2B] focus:outline-none"
              />
            </div>
            <div>
              <label className="font-mono-label mb-1.5 block text-[11px] text-zinc-400">
                Stock Count (blank = unlimited)
              </label>
              <input
                type="number"
                min="0"
                value={stockCount}
                onChange={(e) => setStockCount(e.target.value)}
                placeholder="Unlimited"
                className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#FF5A2B] focus:outline-none"
              />
            </div>
            <div>
              <label className="font-mono-label mb-1.5 block text-[11px] text-zinc-400">
                Description
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Char-grilled cottage cheese in rich gravy"
                className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#FF5A2B] focus:outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-xl border border-white/10 px-4 py-2 text-sm text-zinc-300 hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#FF5A2B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#ff6d42] disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Dish
            </button>
          </div>
        </form>
      )}

      {/* Categorized Menu List */}
      <div className="space-y-6">
        {categories.map((cat) => {
          const items = menuItems.filter((m) => m.category_id === cat.id);
          return (
            <div
              key={cat.id}
              className="rounded-2xl border border-white/[0.09] bg-[#131316] overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-white/[0.07] bg-white/[0.02] px-5 py-3.5">
                <div>
                  <h3 className="text-base font-semibold text-white">
                    {cat.name}{' '}
                    <span className="ml-2 text-xs font-normal text-zinc-500">{cat.name_hi}</span>
                  </h3>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono-label text-[11px] text-zinc-400">
                    {items.length} items · SLA {cat.sla_minutes}m
                  </span>
                  <button
                    type="button"
                    disabled={deletingId === cat.id}
                    onClick={() => handleDeleteCategory(cat.id, cat.name)}
                    title="Remove category"
                    className="inline-flex items-center gap-1 rounded-lg border border-red-500/25 bg-red-500/10 px-2.5 py-1 text-[11px] font-semibold text-red-300 transition hover:bg-red-500/20 disabled:opacity-50"
                  >
                    <Trash2 className="h-3 w-3" />
                    Remove Category
                  </button>
                </div>
              </div>

              {items.length === 0 ? (
                <p className="px-5 py-6 text-sm text-zinc-500">No dishes in this category yet.</p>
              ) : (
                <div className="divide-y divide-white/[0.06]">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 transition hover:bg-white/[0.02]"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span
                          className={`h-3 w-3 shrink-0 rounded-sm border ${
                            item.dietary_type === 'non_veg'
                              ? 'border-red-500 bg-red-500/20'
                              : item.dietary_type === 'jain'
                                ? 'border-amber-400 bg-amber-400/20'
                                : 'border-emerald-500 bg-emerald-500/20'
                          }`}
                          title={item.dietary_type}
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium text-white">{item.name}</span>
                            <span className="text-xs text-zinc-500">{item.name_hi}</span>
                            <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-zinc-300">
                              {stationMap.get(item.station_id) || 'Kitchen'}
                            </span>
                            {item.allergens.map((al) => (
                              <span
                                key={al}
                                className="rounded-md bg-amber-500/10 px-1.5 py-0.5 text-[10px] text-amber-300"
                              >
                                {al}
                              </span>
                            ))}
                          </div>
                          <p className="mt-0.5 text-xs text-zinc-500">
                            {formatCurrency(item.price_paise, sym)} · Stock:{' '}
                            {item.stock_count === null ? 'Unlimited' : item.stock_count}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={togglingId === item.id}
                          onClick={() => handleToggle(item.id, !item.is_available)}
                          className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                            item.is_available
                              ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                              : 'border-red-500/30 bg-red-500/15 text-red-300 hover:bg-red-500/25'
                          }`}
                        >
                          {togglingId === item.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : item.is_available ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : (
                            <XCircle className="h-3.5 w-3.5" />
                          )}
                          {item.is_available ? 'Available' : 'Sold Out'}
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === item.id}
                          onClick={() => handleDeleteDish(item.id, item.name)}
                          title="Remove dish from menu"
                          className="inline-flex items-center gap-1 rounded-xl border border-red-500/25 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-300 transition hover:bg-red-500/20 disabled:opacity-50"
                        >
                          {deletingId === item.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
