'use client';

import { useState } from 'react';
import { X, Sparkles, Loader2 } from 'lucide-react';

const ACCENT_PRESETS = ['#FF5A2B', '#10B981', '#F59E0B', '#3B82F6', '#EC4899', '#8B5CF6'];

interface NewRestaurantModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (slug: string) => void;
}

export function NewRestaurantModal({ open, onClose, onCreated }: NewRestaurantModalProps) {
  const [name, setName] = useState('');
  const [tagline, setTagline] = useState('');
  const [accentColor, setAccentColor] = useState('#FF5A2B');
  const [gstNumber, setGstNumber] = useState('');
  const [taxRatePct, setTaxRatePct] = useState('5');
  const [serviceChargePct, setServiceChargePct] = useState('5');
  const [wifiSsid, setWifiSsid] = useState('');
  const [wifiPassword, setWifiPassword] = useState('');
  const [tablesCount, setTablesCount] = useState('6');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError('Restaurant name is required.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_restaurant',
          name: name.trim(),
          tagline: tagline.trim() || 'Dine-In Kitchen',
          accent_color: accentColor,
          gst_number: gstNumber.trim(),
          tax_rate_pct: Number(taxRatePct) || 0,
          service_charge_pct: Number(serviceChargePct) || 0,
          wifi_ssid: wifiSsid.trim() || `${name.trim().replace(/\s+/g, '')}_Guest`,
          wifi_password: wifiPassword.trim() || 'welcome123',
          tables_count: Math.min(20, Math.max(1, Number(tablesCount) || 6)),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Failed to create restaurant');
        return;
      }
      setName('');
      setTagline('');
      setGstNumber('');
      setWifiSsid('');
      setWifiPassword('');
      onCreated(json.restaurant.slug);
      onClose();
    } catch {
      setError('Network error while creating restaurant.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-2xl border border-white/10 bg-[#131316] p-6 text-white shadow-2xl">
        <div className="mb-5 flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FF5A2B]/15 text-[#FF5A2B]">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <p className="font-mono-label text-[11px] text-[#FF5A2B]">Multi-Tenant Onboarding</p>
              <h2 className="text-lg font-semibold">New Restaurant Wizard</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-zinc-400 transition hover:bg-white/5 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="font-mono-label mb-1.5 block text-[11px] text-zinc-400">
                Restaurant Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Spice Route"
                className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#FF5A2B] focus:outline-none"
              />
            </div>
            <div>
              <label className="font-mono-label mb-1.5 block text-[11px] text-zinc-400">
                Tagline
              </label>
              <input
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="e.g. Modern Coastal Kitchen"
                className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#FF5A2B] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="font-mono-label mb-1.5 block text-[11px] text-zinc-400">
              Brand Accent Colour
            </label>
            <div className="flex flex-wrap items-center gap-2.5">
              {ACCENT_PRESETS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setAccentColor(hex)}
                  className={`h-8 w-8 rounded-full border-2 transition ${
                    accentColor.toLowerCase() === hex.toLowerCase()
                      ? 'scale-110 border-white'
                      : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: hex }}
                  aria-label={`Select colour ${hex}`}
                />
              ))}
              <input
                type="color"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="h-8 w-12 cursor-pointer rounded-lg border border-white/10 bg-[#0B0B0C] p-0.5"
              />
              <span className="font-mono-label text-xs text-zinc-400">{accentColor}</span>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="font-mono-label mb-1.5 block text-[11px] text-zinc-400">
                GST Number
              </label>
              <input
                type="text"
                value={gstNumber}
                onChange={(e) => setGstNumber(e.target.value)}
                placeholder="27AABCU9603R1ZM"
                className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#FF5A2B] focus:outline-none"
              />
            </div>
            <div>
              <label className="font-mono-label mb-1.5 block text-[11px] text-zinc-400">
                Tax %
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="30"
                value={taxRatePct}
                onChange={(e) => setTaxRatePct(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white focus:border-[#FF5A2B] focus:outline-none"
              />
            </div>
            <div>
              <label className="font-mono-label mb-1.5 block text-[11px] text-zinc-400">
                Service Charge %
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="25"
                value={serviceChargePct}
                onChange={(e) => setServiceChargePct(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white focus:border-[#FF5A2B] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="font-mono-label mb-1.5 block text-[11px] text-zinc-400">
                Guest WiFi SSID
              </label>
              <input
                type="text"
                value={wifiSsid}
                onChange={(e) => setWifiSsid(e.target.value)}
                placeholder="SpiceRoute_5G"
                className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#FF5A2B] focus:outline-none"
              />
            </div>
            <div>
              <label className="font-mono-label mb-1.5 block text-[11px] text-zinc-400">
                WiFi Password
              </label>
              <input
                type="text"
                value={wifiPassword}
                onChange={(e) => setWifiPassword(e.target.value)}
                placeholder="welcome123"
                className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#FF5A2B] focus:outline-none"
              />
            </div>
            <div>
              <label className="font-mono-label mb-1.5 block text-[11px] text-zinc-400">
                Tables Count (1-20)
              </label>
              <input
                type="number"
                min="1"
                max="20"
                value={tablesCount}
                onChange={(e) => setTablesCount(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white focus:border-[#FF5A2B] focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-xs text-red-300">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#FF5A2B] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#ff6d42] disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? 'Creating...' : 'Launch Restaurant'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
