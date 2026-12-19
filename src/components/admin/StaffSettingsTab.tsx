'use client';

import { useEffect, useState } from 'react';
import { Users, Settings2, Plus, Loader2, Save, Eye, EyeOff } from 'lucide-react';
import type { StaffRole } from '@/types/domain';
import { AdminDashboardData } from './types';

interface StaffSettingsTabProps {
  data: AdminDashboardData;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function StaffSettingsTab({ data, onRefresh, onToast }: StaffSettingsTabProps) {
  const { restaurant, settings, staff } = data;

  // Staff form
  const [showAddStaff, setShowAddStaff] = useState(false);
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffRole, setStaffRole] = useState<StaffRole>('waiter');
  const [staffPin, setStaffPin] = useState('5555');
  const [addingStaff, setAddingStaff] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [revealPins, setRevealPins] = useState(false);

  // Settings form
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

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffName.trim()) return;
    setAddingStaff(true);
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add_staff',
          restaurantSlug: restaurant.slug,
          name: staffName.trim(),
          email: staffEmail.trim() || `${staffName.trim().toLowerCase().replace(/\s+/g, '')}@${restaurant.slug}.in`,
          role: staffRole,
          pin: staffPin.trim() || '5555',
        }),
      });
      if (!res.ok) throw new Error('Failed');
      setStaffName('');
      setStaffEmail('');
      setStaffPin('5555');
      setShowAddStaff(false);
      await onRefresh();
      onToast('Staff member added to roster');
    } catch {
      onToast('Failed to add staff member');
    } finally {
      setAddingStaff(false);
    }
  };

  const handleToggleAccess = async (staffId: string, nextActive: boolean) => {
    setTogglingId(staffId);
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'toggle_staff_access',
          restaurantSlug: restaurant.slug,
          staffId,
          is_active: nextActive,
        }),
      });
      if (!res.ok) throw new Error('Failed');
      await onRefresh();
      onToast(nextActive ? 'Worker access allowed' : 'Worker access revoked');
    } catch {
      onToast('Could not update worker access');
    } finally {
      setTogglingId(null);
    }
  };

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
            sla_default_minutes: Number(slaDefault) || 15,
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
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Staff Roster */}
      <div className="rounded-2xl border border-white/[0.09] bg-[#131316] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#FF5A2B]" />
            <div>
              <h3 className="text-base font-semibold text-white">Staff Roster</h3>
              <p className="text-xs text-zinc-500">{staff.length} team members with POS PINs</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRevealPins((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-3 py-2 text-xs text-zinc-300 hover:bg-white/5"
            >
              {revealPins ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {revealPins ? 'Hide PINs' : 'Show PINs'}
            </button>
            <button
              type="button"
              onClick={() => setShowAddStaff((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5A2B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#ff6d42]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Staff
            </button>
          </div>
        </div>

        {showAddStaff && (
          <form
            onSubmit={handleAddStaff}
            className="rounded-xl border border-[#FF5A2B]/30 bg-[#0B0B0C] p-4 space-y-3"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="font-mono-label mb-1 block text-[10px] text-zinc-400">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  placeholder="Rohan Verma"
                  className="w-full rounded-lg border border-white/10 bg-[#131316] px-3 py-2 text-sm text-white focus:border-[#FF5A2B] focus:outline-none"
                />
              </div>
              <div>
                <label className="font-mono-label mb-1 block text-[10px] text-zinc-400">
                  Email
                </label>
                <input
                  type="email"
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  placeholder="rohan@zaika.in"
                  className="w-full rounded-lg border border-white/10 bg-[#131316] px-3 py-2 text-sm text-white focus:border-[#FF5A2B] focus:outline-none"
                />
              </div>
              <div>
                <label className="font-mono-label mb-1 block text-[10px] text-zinc-400">
                  Role
                </label>
                <select
                  value={staffRole}
                  onChange={(e) => setStaffRole(e.target.value as StaffRole)}
                  className="w-full rounded-lg border border-white/10 bg-[#131316] px-3 py-2 text-sm text-white focus:border-[#FF5A2B] focus:outline-none"
                >
                  <option value="waiter">Waiter</option>
                  <option value="kitchen">Kitchen</option>
                  <option value="cashier">Cashier</option>
                  <option value="manager">Manager</option>
                  <option value="owner">Owner</option>
                </select>
              </div>
              <div>
                <label className="font-mono-label mb-1 block text-[10px] text-zinc-400">
                  4-Digit PIN
                </label>
                <input
                  type="text"
                  maxLength={4}
                  pattern="[0-9]{4}"
                  value={staffPin}
                  onChange={(e) => setStaffPin(e.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-[#131316] px-3 py-2 font-mono text-sm text-white focus:border-[#FF5A2B] focus:outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddStaff(false)}
                className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={addingStaff}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF5A2B] px-4 py-1.5 text-xs font-semibold text-white"
              >
                {addingStaff && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Save Member
              </button>
            </div>
          </form>
        )}

        <div className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.07] bg-[#0B0B0C]">
          {staff.map((m) => (
            <div key={m.id} className="flex items-center justify-between px-4 py-3.5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-white">{m.name}</span>
                  <span className="font-mono-label rounded-md bg-white/10 px-2 py-0.5 text-[10px] text-zinc-300">
                    {m.role}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-zinc-500">{m.email}</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <span className="font-mono text-xs text-zinc-300">
                    PIN: {revealPins ? m.pin : '••••'}
                  </span>
                  <p className={`text-[10px] ${m.is_active ? 'text-emerald-400' : 'text-red-400'}`}>
                    {m.is_active ? 'Allowed' : 'Revoked'}
                  </p>
                </div>
                {m.role !== 'owner' && (
                  <button
                    type="button"
                    disabled={togglingId === m.id}
                    onClick={() => handleToggleAccess(m.id, !m.is_active)}
                    className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                      m.is_active
                        ? 'border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20'
                        : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                    }`}
                  >
                    {m.is_active ? 'Revoke' : 'Allow'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Restaurant Settings */}
      <form
        onSubmit={handleSaveSettings}
        className="rounded-2xl border border-white/[0.09] bg-[#131316] p-6 space-y-5"
      >
        <div className="flex items-center gap-2">
          <Settings2 className="h-4 w-4 text-[#FF5A2B]" />
          <div>
            <h3 className="text-base font-semibold text-white">Operations & Brand Settings</h3>
            <p className="text-xs text-zinc-500">Live updates apply to guest & kitchen apps</p>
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
              WiFi Password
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
              Tax Rate (%)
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
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="font-mono-label mb-1.5 block text-[10px] text-zinc-400">
              SLA Default (min)
            </label>
            <input
              type="number"
              min="1"
              value={slaDefault}
              onChange={(e) => setSlaDefault(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white focus:border-[#FF5A2B] focus:outline-none"
            />
          </div>
          <div>
            <label className="font-mono-label mb-1.5 block text-[10px] text-zinc-400">
              SLA Amber (min)
            </label>
            <input
              type="number"
              min="1"
              value={slaAmber}
              onChange={(e) => setSlaAmber(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white focus:border-[#FF5A2B] focus:outline-none"
            />
          </div>
          <div>
            <label className="font-mono-label mb-1.5 block text-[10px] text-zinc-400">
              SLA Red (min)
            </label>
            <input
              type="number"
              min="1"
              value={slaRed}
              onChange={(e) => setSlaRed(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white focus:border-[#FF5A2B] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-[#0B0B0C] px-4 py-3">
            <div>
              <span className="block text-sm font-medium text-white">Auto-Accept Orders</span>
              <span className="text-xs text-zinc-500">Route straight to KDS</span>
            </div>
            <input
              type="checkbox"
              checked={autoAccept}
              onChange={(e) => setAutoAccept(e.target.checked)}
              className="h-4 w-4 accent-[#FF5A2B]"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-[#0B0B0C] px-4 py-3">
            <div>
              <span className="block text-sm font-medium text-white">Sound Alerts</span>
              <span className="text-xs text-zinc-500">Chime on new KDS / calls</span>
            </div>
            <input
              type="checkbox"
              checked={soundEnabled}
              onChange={(e) => setSoundEnabled(e.target.checked)}
              className="h-4 w-4 accent-[#FF5A2B]"
            />
          </label>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0B0B0C] px-4 py-3">
          <div>
            <span className="block text-sm font-medium text-white">Brand Accent Colour</span>
            <span className="font-mono text-xs text-zinc-500">{accentColor}</span>
          </div>
          <input
            type="color"
            value={accentColor}
            onChange={(e) => setAccentColor(e.target.value)}
            className="h-9 w-14 cursor-pointer rounded-lg border border-white/10 bg-[#131316] p-0.5"
          />
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={savingSettings}
            className="inline-flex items-center gap-2 rounded-xl bg-[#FF5A2B] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#ff6d42] disabled:opacity-50"
          >
            {savingSettings ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Save Settings
          </button>
        </div>
      </form>
    </div>
  );
}
