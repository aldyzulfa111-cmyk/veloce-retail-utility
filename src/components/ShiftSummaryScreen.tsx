import { AlertTriangle, ArrowRight, CheckCircle2, FileDown, FileSpreadsheet, RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Cashier, PaymentMethod, SparePart, Transaction, UserRole } from '../types/retail';
import {
  buildCashierPerformance,
  CashierPerformanceTable,
} from './CashierPerformanceTable';
import {
  exportTransactionsToCsv,
  exportTransactionsToPdf,
  type ExportScope,
} from '../utils/exportTransactions';
import { formatRupiah, getStockStatus } from '../utils/format';
import { StockStatusBadge } from './StatusBadge';
import { ShiftCharts } from './ShiftCharts';

interface ShiftSummaryScreenProps {
  parts: SparePart[];
  transactions: Transaction[];
  cashiers: Cashier[];
  role: UserRole;
  onJumpToLowStock: () => void;
  onResetDemoData: () => void;
}

const ALL_METHODS: PaymentMethod[] = ['Tunai', 'QRIS', 'Debit / EDC', 'Transfer Bank'];

export function ShiftSummaryScreen({
  parts,
  transactions,
  cashiers,
  role,
  onJumpToLowStock,
  onResetDemoData,
}: ShiftSummaryScreenProps) {
  const [exportScope, setExportScope] = useState<ExportScope>('all');
  const [exportFeedback, setExportFeedback] = useState<string | null>(null);

  const summary = useMemo(() => {
    const completed = transactions.filter((t) => t.status === 'Selesai');
    const voidedCount = transactions.filter((t) => t.status === 'Void').length;

    const totalRevenue = completed.reduce((s, t) => s + t.total, 0);
    const totalJasaPasang = completed.reduce((s, t) => s + t.jasaPasang, 0);
    const avgBasket = completed.length > 0 ? totalRevenue / completed.length : 0;

    let totalCost = 0;
    const itemSalesMap = new Map<
      string,
      { partId: string; sku: string; name: string; qty: number; revenue: number }
    >();

    const methodMap = new Map<PaymentMethod, { count: number; total: number }>();
    for (const m of ALL_METHODS) methodMap.set(m, { count: 0, total: 0 });

    for (const trx of completed) {
      const mEntry = methodMap.get(trx.paymentMethod) ?? { count: 0, total: 0 };
      mEntry.count += 1;
      mEntry.total += trx.total;
      methodMap.set(trx.paymentMethod, mEntry);

      for (const item of trx.items) {
        totalCost += item.hargaModal * item.quantity;
        const existing = itemSalesMap.get(item.partId);
        if (existing) {
          existing.qty += item.quantity;
          existing.revenue += item.subtotal;
        } else {
          itemSalesMap.set(item.partId, {
            partId: item.partId,
            sku: item.sku,
            name: item.name,
            qty: item.quantity,
            revenue: item.subtotal,
          });
        }
      }
    }

    const grossProfit = totalRevenue - totalCost;
    const marginPct = totalRevenue > 0 ? Math.round((grossProfit / totalRevenue) * 100) : 0;

    const topItems = Array.from(itemSalesMap.values())
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5);

    const lowStockParts = parts.filter((p) => {
      const st = getStockStatus(p.stock, p.minStock);
      return st === 'Menipis' || st === 'Habis';
    });

    const supplierMap = new Map<string, { supplier: string; skuCount: number; stockValue: number }>();
    for (const part of parts) {
      const entry = supplierMap.get(part.supplierName) ?? {
        supplier: part.supplierName,
        skuCount: 0,
        stockValue: 0,
      };
      entry.skuCount += 1;
      entry.stockValue += part.stock * part.hargaModal;
      supplierMap.set(part.supplierName, entry);
    }

    return {
      completedCount: completed.length,
      voidedCount,
      totalTax: completed.reduce((s, t) => s + (t.taxAmount ?? 0), 0),
      totalRevenue,
      totalJasaPasang,
      avgBasket,
      grossProfit,
      marginPct,
      methodMap,
      topItems,
      lowStockParts,
      suppliers: Array.from(supplierMap.values()),
    };
  }, [parts, transactions]);

  const performance = useMemo(
    () => buildCashierPerformance(cashiers, transactions),
    [cashiers, transactions]
  );

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-[1440px] mx-auto w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[24px] sm:text-[28px] font-bold text-[#16324F] leading-tight">
            Ringkasan Shift &amp; Operasional
          </h1>
          <p className="text-sm text-[#526171] mt-0.5">
            Rekap penjualan aktif shift hari ini, distribusi metode bayar, dan daftar stok prioritas.
          </p>
        </div>

        <button
          type="button"
          onClick={onResetDemoData}
          className="min-h-[48px] px-4 rounded-[10px] bg-white border border-[#AAB7C4] hover:border-[#245477] hover:bg-[#F5F7FA] text-[#16324F] text-base font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          <span>Reset Data Shift</span>
        </button>
      </div>

      {/* Managerial Transaction History Export Bar (CSV / PDF) */}
      <section
        aria-label="Ekspor laporan riwayat transaksi"
        className="bg-white border border-[#AAB7C4] rounded-[10px] p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
      >
        <div className="space-y-0.5">
          <div className="text-base font-bold text-[#16324F]">
            Ekspor Laporan Riwayat Transaksi
          </div>
          <p className="text-sm text-[#526171]">
            {role === 'manajer'
              ? 'Mencakup rincian onderdil, nominal penjualan, harga modal, laba kotor, dan margin.'
              : 'Mencakup rincian onderdil, metode pembayaran, dan status transaksi shift.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Pilih cakupan transaksi yang diekspor"
            value={exportScope}
            onChange={(e) => setExportScope(e.target.value as ExportScope)}
            className="min-h-[48px] px-3.5 rounded-[10px] bg-white border border-[#AAB7C4] text-base font-medium text-[#17212B]"
          >
            <option value="all">Semua Transaksi ({transactions.length})</option>
            <option value="completed">Hanya Selesai ({summary.completedCount})</option>
          </select>

          <button
            type="button"
            disabled={transactions.length === 0}
            onClick={() => {
              const count = exportTransactionsToCsv(transactions, role, exportScope);
              setExportFeedback(`Berhasil mengunduh CSV (${count} transaksi).`);
              setTimeout(() => setExportFeedback(null), 3500);
            }}
            className="min-h-[48px] px-4 rounded-[10px] bg-white border border-[#AAB7C4] hover:border-[#245477] hover:bg-[#EDF4FF] disabled:bg-[#E2E7EC] disabled:text-[#526171] text-[#16324F] text-base font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
          >
            <FileSpreadsheet className="w-5 h-5" aria-hidden="true" />
            <span>Unduh CSV</span>
          </button>

          <button
            type="button"
            disabled={transactions.length === 0}
            onClick={() => {
              const count = exportTransactionsToPdf(transactions, role, exportScope);
              setExportFeedback(`Berhasil mengunduh PDF (${count} transaksi).`);
              setTimeout(() => setExportFeedback(null), 3500);
            }}
            className="min-h-[48px] px-5 rounded-[10px] bg-[#F59A23] hover:bg-[#E28A18] active:bg-[#CF7B0F] disabled:bg-[#E2E7EC] disabled:text-[#526171] text-[#17212B] text-base font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
          >
            <FileDown className="w-5 h-5" aria-hidden="true" />
            <span>Unduh PDF</span>
          </button>
        </div>
      </section>

      {exportFeedback && (
        <div
          role="status"
          className="px-4 py-3 rounded-[10px] bg-[#DDF3E6] border border-[#12623A] text-[#12623A] text-base font-semibold flex items-center gap-2"
        >
          <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{exportFeedback}</span>
        </div>
      )}

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-[10px] bg-white border border-[#AAB7C4]">
          <div className="text-sm font-medium text-[#526171]">Omzet Penjualan Bersih</div>
          <div className="text-[28px] font-bold text-[#16324F] mt-1 tnum">
            {formatRupiah(summary.totalRevenue)}
          </div>
          <div className="text-sm text-[#526171] mt-1 tnum">
            {summary.completedCount} transaksi selesai · {summary.voidedCount} void
          </div>
          {summary.totalTax > 0 && (
            <div className="text-sm text-[#526171] mt-1 tnum">
              Termasuk PPN {formatRupiah(summary.totalTax)}
            </div>
          )}
        </div>

        <div className="p-5 rounded-[10px] bg-white border border-[#AAB7C4]">
          <div className="text-sm font-medium text-[#526171]">Rata-rata Keranjang</div>
          <div className="text-[28px] font-bold text-[#16324F] mt-1 tnum">
            {formatRupiah(summary.avgBasket)}
          </div>
          <div className="text-sm text-[#526171] mt-1">Per transaksi selesai</div>
        </div>

        <div className="p-5 rounded-[10px] bg-white border border-[#AAB7C4]">
          <div className="text-sm font-medium text-[#526171]">Pendapatan Jasa Pasang</div>
          <div className="text-[28px] font-bold text-[#16324F] mt-1 tnum">
            {formatRupiah(summary.totalJasaPasang)}
          </div>
          <div className="text-sm text-[#526171] mt-1">Pemasangan di bengkel konter</div>
        </div>

        {/* Role-Based Visual Isolation: Laba Kotor omitted completely in Kasir DOM */}
        {role === 'manajer' ? (
          <div className="p-5 rounded-[10px] bg-white border border-[#AAB7C4]">
            <div className="text-sm font-medium text-[#12623A]">Estimasi Laba Kotor</div>
            <div className="text-[28px] font-bold text-[#12623A] mt-1 tnum">
              {formatRupiah(summary.grossProfit)}
            </div>
            <div className="text-sm text-[#526171] mt-1 tnum">
              Margin bersih rata-rata: {summary.marginPct}%
            </div>
          </div>
        ) : (
          <div className="p-5 rounded-[10px] bg-white border border-[#AAB7C4]">
            <div className="text-sm font-medium text-[#714400]">Perlu Restok Segera</div>
            <div className="text-[28px] font-bold text-[#714400] mt-1 tnum">
              {summary.lowStockParts.length} SKU
            </div>
            <div className="text-sm text-[#526171] mt-1">Stok menipis atau habis</div>
          </div>
        )}
      </div>

      {role === 'manajer' && (
        <CashierPerformanceTable rows={performance.rows} total={performance.total} />
      )}

      {/* Recharts Visualizations: Daily Revenue Trend & Top Selling Categories */}
      <ShiftCharts parts={parts} transactions={transactions} />

      {/* Two-Column Breakdown: Payment Methods + Low Stock Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Payment Method Breakdown */}
        <div className="bg-white border border-[#AAB7C4] rounded-[10px] overflow-hidden">
          <div className="px-5 py-4 bg-[#16324F] text-white">
            <h2 className="text-base font-bold uppercase tracking-wide">
              Rekap Metode Pembayaran
            </h2>
          </div>
          <div className="divide-y divide-[#AAB7C4]">
            {ALL_METHODS.map((method) => {
              const entry = summary.methodMap.get(method) ?? { count: 0, total: 0 };
              const pct =
                summary.totalRevenue > 0
                  ? Math.round((entry.total / summary.totalRevenue) * 100)
                  : 0;
              return (
                <div key={method} className="p-4 space-y-2">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="text-base font-semibold text-[#17212B]">{method}</div>
                      <div className="text-sm text-[#526171] tnum">{entry.count} transaksi</div>
                    </div>
                    <div className="text-right">
                      <div className="text-base font-bold text-[#16324F] tnum">
                        {formatRupiah(entry.total)}
                      </div>
                      <div className="text-sm text-[#526171] tnum">{pct}%</div>
                    </div>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#E3EFFF] overflow-hidden">
                    <div
                      className="h-full bg-[#245477] rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Low Stock Alert Panel */}
        <div className="bg-white border border-[#AAB7C4] rounded-[10px] overflow-hidden flex flex-col">
          <div className="px-5 py-4 bg-[#16324F] text-white flex items-center justify-between gap-3">
            <h2 className="text-base font-bold uppercase tracking-wide flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-[#F59A23]" aria-hidden="true" />
              <span>Peringatan Stok Menipis &amp; Habis</span>
            </h2>
            <span className="text-sm font-bold tnum text-[#F59A23]">
              {summary.lowStockParts.length} SKU
            </span>
          </div>

          <div className="flex-1 divide-y divide-[#AAB7C4]">
            {summary.lowStockParts.length === 0 ? (
              <div className="p-8 text-center text-base text-[#12623A] font-semibold">
                Seluruh onderdil dalam batas stok aman.
              </div>
            ) : (
              summary.lowStockParts.map((part) => {
                const st = getStockStatus(part.stock, part.minStock);
                return (
                  <div
                    key={part.id}
                    className="p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-base font-semibold text-[#17212B] truncate">
                        {part.name}
                      </div>
                      <div className="text-sm text-[#526171] tnum">
                        {part.sku} · {part.rackLocation} · Batas min: {part.minStock}
                      </div>
                    </div>
                    <StockStatusBadge status={st} stockCount={part.stock} />
                  </div>
                );
              })
            )}
          </div>

          <div className="p-4 bg-[#F5F7FA] border-t border-[#AAB7C4]">
            <button
              type="button"
              onClick={onJumpToLowStock}
              className="w-full min-h-[48px] px-4 rounded-[10px] bg-white border border-[#AAB7C4] hover:border-[#245477] text-[#16324F] text-base font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <span>Kelola &amp; Restok di Inventaris</span>
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Top Selling Items */}
      <div className="bg-white border border-[#AAB7C4] rounded-[10px] overflow-hidden">
        <div className="px-5 py-4 bg-[#16324F] text-white">
          <h2 className="text-base font-bold uppercase tracking-wide">
            Onderdil Terlaris Shift Ini
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-[#F5F7FA] border-b border-[#AAB7C4] text-sm font-bold text-[#16324F] uppercase">
                <th className="py-3 px-4">SKU</th>
                <th className="py-3 px-4">Nama Onderdil</th>
                <th className="py-3 px-4 text-right">Terjual</th>
                <th className="py-3 px-4 text-right">Total Penjualan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#AAB7C4]">
              {summary.topItems.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 px-4 text-center text-base text-[#526171]">
                    Belum ada penjualan selesai pada shift ini.
                  </td>
                </tr>
              ) : (
                summary.topItems.map((item) => (
                  <tr key={item.partId} className="min-h-[52px]">
                    <td className="py-3 px-4 text-base font-semibold text-[#16324F] tnum">
                      {item.sku}
                    </td>
                    <td className="py-3 px-4 text-base font-medium text-[#17212B]">{item.name}</td>
                    <td className="py-3 px-4 text-right text-base font-bold text-[#17212B] tnum">
                      {item.qty} unit
                    </td>
                    <td className="py-3 px-4 text-right text-base font-bold text-[#16324F] tnum">
                      {formatRupiah(item.revenue)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Role-Based Visual Isolation: Supplier Summary completely excluded from Kasir DOM */}
      {role === 'manajer' && (
        <div className="bg-white border border-[#AAB7C4] rounded-[10px] overflow-hidden">
          <div className="px-5 py-4 bg-[#16324F] text-white">
            <h2 className="text-base font-bold uppercase tracking-wide">
              Ringkasan Aset Stok per Pemasok (Khusus Manajer)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-[#F5F7FA] border-b border-[#AAB7C4] text-sm font-bold text-[#16324F] uppercase">
                  <th className="py-3 px-4">Nama Perusahaan Pemasok</th>
                  <th className="py-3 px-4 text-right">Jumlah SKU</th>
                  <th className="py-3 px-4 text-right">Nilai Modal Stok Aktif</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#AAB7C4]">
                {summary.suppliers.map((sup) => (
                  <tr key={sup.supplier} className="min-h-[52px]">
                    <td className="py-3 px-4 text-base font-semibold text-[#17212B]">
                      {sup.supplier}
                    </td>
                    <td className="py-3 px-4 text-right text-base text-[#17212B] tnum">
                      {sup.skuCount} SKU
                    </td>
                    <td className="py-3 px-4 text-right text-base font-bold text-[#16324F] tnum">
                      {formatRupiah(sup.stockValue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
