'use client';

import { useState } from 'react';
import Link from 'next/link';
import { jsPDF } from 'jspdf';
import { FileDown, Download, RefreshCw, ExternalLink, Loader2, QrCode } from 'lucide-react';
import { AdminDashboardData } from './types';

interface TablesQrTabProps {
  data: AdminDashboardData;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function TablesQrTab({ data, onRefresh, onToast }: TablesQrTabProps) {
  const { restaurant, tables, qrLinks, zones } = data;
  const [regeneratingId, setRegeneratingId] = useState<string | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);

  const zoneMap = new Map(zones.map((z) => [z.id, z.name]));
  const qrMap = new Map(qrLinks.map((q) => [q.tableId, q]));

  const handleRegenerate = async (tableId: string, code: string) => {
    setRegeneratingId(tableId);
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'regenerate_qr',
          restaurantSlug: restaurant.slug,
          tableId,
        }),
      });
      if (!res.ok) throw new Error('Failed');
      await onRefresh();
      onToast(`QR revoked & regenerated for ${code}`);
    } catch {
      onToast('Could not regenerate QR');
    } finally {
      setRegeneratingId(null);
    }
  };

  const handleDownloadPng = (dataUrl: string, code: string) => {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${restaurant.slug}-${code}-qr.png`;
    a.click();
  };

  const handleDownloadA4Pdf = async () => {
    setExportingPdf(true);
    try {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageW = 210;
      const pageH = 297;
      const cols = 2;
      const rowsPerPage = 3;
      const perPage = cols * rowsPerPage;
      const marginX = 15;
      const marginY = 24;
      const cellW = (pageW - marginX * 2 - 10) / cols;
      const cellH = (pageH - marginY - 18 - 10) / rowsPerPage;

      tables.forEach((tbl, idx) => {
        if (idx > 0 && idx % perPage === 0) {
          doc.addPage();
        }
        const pageIdx = idx % perPage;
        const col = pageIdx % cols;
        const row = Math.floor(pageIdx / cols);

        if (pageIdx === 0) {
          doc.setFontSize(14);
          doc.setTextColor(24, 22, 21);
          doc.text(`${restaurant.name} — Table QR Codes`, marginX, 15);
          doc.setFontSize(9);
          doc.setTextColor(110, 105, 100);
          doc.text('Scan with phone camera to open live menu & pay at table', pageW - marginX, 15, {
            align: 'right',
          });
        }

        const x = marginX + col * (cellW + 10);
        const y = marginY + row * (cellH + 5);

        doc.setDrawColor(220, 215, 208);
        doc.setFillColor(250, 248, 245);
        doc.roundedRect(x, y, cellW, cellH, 4, 4, 'FD');

        doc.setFontSize(13);
        doc.setTextColor(24, 22, 21);
        doc.text(`${tbl.label} (${tbl.code})`, x + cellW / 2, y + 10, { align: 'center' });

        const qr = qrMap.get(tbl.id);
        if (qr?.dataUrl) {
          const qrSize = 46;
          doc.addImage(qr.dataUrl, 'PNG', x + (cellW - qrSize) / 2, y + 14, qrSize, qrSize);
        }

        doc.setFontSize(8);
        doc.setTextColor(110, 105, 100);
        doc.text(
          `${restaurant.tagline || 'Scan to Order'} · v${tbl.qr_token_version}`,
          x + cellW / 2,
          y + 66,
          { align: 'center' }
        );
        doc.setFontSize(7);
        doc.text(`/r/${restaurant.slug}/t/${tbl.code}`, x + cellW / 2, y + 71, {
          align: 'center',
        });
      });

      doc.save(`${restaurant.slug}-tables-a4-qr.pdf`);
      onToast('A4 QR PDF downloaded');
    } catch {
      onToast('Failed to generate A4 PDF');
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono-label text-[11px] text-zinc-400">
            {tables.length} Active Tables · Signed Token Rotation
          </p>
          <h2 className="text-xl font-semibold text-white">Tables & QR Standees</h2>
        </div>
        <button
          type="button"
          onClick={handleDownloadA4Pdf}
          disabled={exportingPdf || tables.length === 0}
          className="inline-flex items-center gap-2 rounded-xl bg-[#FF5A2B] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#ff6d42] disabled:opacity-50"
        >
          {exportingPdf ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <FileDown className="h-4 w-4" />
          )}
          Download A4 QR PDF
        </button>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {tables.map((tbl) => {
          const qr = qrMap.get(tbl.id);
          const isRegen = regeneratingId === tbl.id;
          return (
            <div
              key={tbl.id}
              className="flex flex-col justify-between rounded-2xl border border-white/[0.09] bg-[#131316] p-5"
            >
              <div>
                <div className="mb-4 flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-label rounded-md bg-[#FF5A2B]/15 px-2 py-0.5 text-xs font-bold text-[#FF5A2B]">
                        {tbl.code}
                      </span>
                      <h3 className="text-base font-semibold text-white">{tbl.label}</h3>
                    </div>
                    <p className="mt-1 text-xs text-zinc-400">
                      {zoneMap.get(tbl.zone_id) || 'Main Floor'} · {tbl.capacity} seats · Token v
                      {tbl.qr_token_version}
                    </p>
                  </div>
                  <span className="font-mono-label rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] text-zinc-300">
                    {tbl.state.replace('_', ' ')}
                  </span>
                </div>

                <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-white p-4">
                  {qr?.dataUrl ? (
                    <img
                      src={qr.dataUrl}
                      alt={`QR code for ${tbl.label}`}
                      className="h-40 w-40 object-contain"
                    />
                  ) : (
                    <div className="flex h-40 w-40 items-center justify-center text-zinc-400">
                      <QrCode className="h-12 w-12" />
                    </div>
                  )}
                </div>

                <p className="mt-2.5 truncate text-center font-mono text-[11px] text-zinc-500">
                  {qr?.url || `/r/${restaurant.slug}/t/${tbl.code}`}
                </p>
              </div>

              <div className="mt-4 space-y-2 pt-3 border-t border-white/[0.07]">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={!qr?.dataUrl}
                    onClick={() => qr && handleDownloadPng(qr.dataUrl, tbl.code)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-[#0B0B0C] px-3 py-2 text-xs font-medium text-zinc-200 transition hover:border-white/25 hover:text-white"
                  >
                    <Download className="h-3.5 w-3.5" />
                    PNG
                  </button>
                  <button
                    type="button"
                    disabled={isRegen}
                    onClick={() => handleRegenerate(tbl.id, tbl.code)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-300 transition hover:bg-amber-500/20 disabled:opacity-50"
                  >
                    {isRegen ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="h-3.5 w-3.5" />
                    )}
                    Revoke & Regen
                  </button>
                </div>

                <Link
                  href={`/r/${restaurant.slug}/t/${tbl.code}`}
                  target="_blank"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-white/5 px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#FF5A2B] hover:text-white"
                >
                  Open Guest App
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
