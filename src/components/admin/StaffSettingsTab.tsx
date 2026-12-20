'use client';

import { useEffect, useState } from 'react';
import { Settings2, Loader2, Save } from 'lucide-react';
import { AdminDashboardData } from './types';

interface StaffSettingsTabProps {
  data: AdminDashboardData;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function StaffSettingsTab({ data, onRefresh, onToast }: StaffSettingsTabProps) {
  const { restaurant, settings } = data;

  const [wifiSsid, setWifiSsid] = useState(settings.wifi_ssid);
  const [wifiPassword, setWifiPassword] = useState(settings.wifi_password);
  const [taxRatePct, setTaxRatePct] = useState(String(settings.tax_rate_pct));
  const [serviceChargePct, setServiceChargePct] = useState(String(settings.service_charge_pct));
  const [slaDefault, setSlaDefault] = useState(String(settings.sla_default_minutes));
  const [slaAmber, setSlaAmber] = useState(String(settings.sla_amber_minutes));
  const [slaRed, setSlaRed] = useState(String(settings.sla_red_minutes));
  const [autoAccept, setAutoAccept] = useState(settings.auto_accept_orders);
  const [soundEnabled, setSoundEnabled] = useState(settings.sound_enabled);
  const [accentColor, setAccentColor] = useState(restaurant.accent_color || '#FF5A2B');
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setWifiSsid(settings.wifi_ssid);
    setWifiPassword(settings.wifi_password);
    setTaxRatePct(String(settings.tax_rate_pct));
    setServiceChargePct(String(settings.service_charge_pct));
    setSlaDefault(String(settings.sla_default_minutes));
    setSlaAmber(String(settings.sla_amber_minutes));
    setSlaRed(String(settings.sla_red_minutes));
    setAutoAccept(settings.auto_accept_orders);
    setSoundEnabled(settings.sound_enabled);
    setAccentColor(restaurant.accent_color || '#FF5A2B');
  }, [restaurant.id, restaurant.accent_color, settings]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_settings',
          restaurantSlug: restaurant.slug,
          settings: {
            wifi_ssid: wifiSsid.trim(),
            wifi_password: wifiPassword.trim(),
            tax_rate_pct: Number(taxRatePct) || 0,
            service_charge_pct: Number(serviceChargePct) || 0,
            sla_default_minutes: Number(slaDefault) || 10,
            sla_amber_minutes: Number(slaAmber) || 10,
            sla_red_minutes: Number(slaRed) || 15,
            auto_accept_orders: autoAccept,
            sound_enabled: soundEnabled,
          },
          restaurant: {
            accent_color: accentColor,
          },
        }),
      });
      if (!res.ok) throw new Error('Failed');
      await onRefresh();
      onToast('Restaurant settings saved');
    } catch {
      onToast('Failed to save settings');
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="max-w-3xl">
      <form
        onSubmit={handleSaveSettings}
        className="rounded-2xl border border-white/[0.09] bg-[#131316] p-6 space-y-5"
      >
        <div className="flex items-center gap-2">
          <Settings2 className="h-4 w-4 text-[#FF5A2B]" />
          <div>
            <h3 className="text-base font-semibold text-white">Operations &amp; Brand Settings</h3>
            <p className="text-xs text-zinc-500">Live updates apply to guest &amp; kitchen apps</p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="font-mono-label mb-1.5 block text-[10px] text-zinc-400">
              Guest WiFi SSID
            </label>
            <input
              type="text"
              value={wifiSsid}
              onChange={(e) => setWifiSsid(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white focus:border-[#FF5A2B] focus:outline-none"
            />
          </div>
          <div>
            <label className="font-mono-label mb-1.5 block text-[10px] text-zinc-400">
              Guest WiFi Password
            </label>
            <input
              type="text"
              value={wifiPassword}
              onChange={(e) => setWifiPassword(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white focus:border-[#FF5A2B] focus:outline-none"
            />
          </div>
          <div>
            <label className="font-mono-label mb-1.5 block text-[10px] text-zinc-400">
              GST / Tax Rate (%)
            </label>
            <input
              type="number"
              step="0.5"
              value={taxRatePct}
              onChange={(e) => setTaxRatePct(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white focus:border-[#FF5A2B] focus:outline-none"
            />
          </div>
          <div>
            <label className="font-mono-label mb-1.5 block text-[10px] text-zinc-400">
              Service Charge (%)
            </label>
            <input
              type="number"
              step="0.5"
              value={serviceChargePct}
              onChange={(e) => setServiceChargePct(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white focus:border-[#FF5A2B] focus:outline-none"
            />
          </div>
          <div>
            <label className="font-mono-label mb-1.5 block text-[10px] text-zinc-400">
              Default Prep ETA (min)
            </label>
            <input
              type="number"
              value={slaDefault}
              onChange={(e) => setSlaDefault(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white focus:border-[#FF5A2B] focus:outline-none"
            />
          </div>
          <div>
            <label className="font-mono-label mb-1.5 block text-[10px] text-zinc-400">
              SLA Amber / Red (min)
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                value={slaAmber}
                onChange={(e) => setSlaAmber(e.target.value)}
                aria-label="SLA Amber minutes"
                className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-3 py-2.5 text-sm text-white focus:border-[#FF5A2B] focus:outline-none"
              />
              <input
                type="number"
                value={slaRed}
                onChange={(e) => setSlaRed(e.target.value)}
                aria-label="SLA Red minutes"
                className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-3 py-2.5 text-sm text-white focus:border-[#FF5A2B] focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="font-mono-label mb-1.5 block text-[10px] text-zinc-400">
            Brand Accent Colour
          </label>
          <div className="flex items-center gap-3">
            <input
              type="color"
              value={accentColor}
              onChange={(e) => setAccentColor(e.target.value)}
              className="h-10 w-12 cursor-pointer rounded-lg border border-white/10 bg-[#0B0B0C] p-1"
            />
            <span className="font-mono text-xs text-zinc-400">{accentColor}</span>
          </div>
        </div>

        <div className="space-y-2.5 pt-1">
          <label className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-[#0B0B0C] px-4 py-3 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-white">Auto-Accept Guest Orders</p>
              <p className="text-xs text-zinc-500">Send directly to kitchen stations on submit</p>
            </div>
            <input
              type="checkbox"
              checked={autoAccept}
              onChange={(e) => setAutoAccept(e.target.checked)}
              className="h-4 w-4 accent-[#FF5A2B]"
            />
          </label>

          <label className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-[#0B0B0C] px-4 py-3 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-white">KDS &amp; POS Sound Alerts</p>
              <p className="text-xs text-zinc-500">Play audio chime on new tickets and calls</p>
            </div>
            <input
              type="checkbox"
              checked={soundEnabled}
              onChange={(e) => setSoundEnabled(e.target.checked)}
              className="h-4 w-4 accent-[#FF5A2B]"
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={savingSettings}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF5A2B] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#ff6d42] disabled:opacity-50"
        >
          {savingSettings ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          Save Settings
        </button>
      </form>
    </div>
  );
}
