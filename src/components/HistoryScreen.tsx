import { FileText, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { PaymentMethod, Transaction, TransactionStatus } from '../types/retail';
import { formatDateTime, formatRupiah } from '../utils/format';
import { TransactionStatusBadge } from './StatusBadge';

interface HistoryScreenProps {
  transactions: Transaction[];
  onSelectTransaction: (transaction: Transaction) => void;
}

export function HistoryScreen({ transactions, onSelectTransaction }: HistoryScreenProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [methodFilter, setMethodFilter] = useState<'Semua' | PaymentMethod>('Semua');
  const [statusFilter, setStatusFilter] = useState<'Semua' | TransactionStatus>('Semua');

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((trx) => {
      if (methodFilter !== 'Semua' && trx.paymentMethod !== methodFilter) return false;
      if (statusFilter !== 'Semua' && trx.status !== statusFilter) return false;
      if (!q) return true;
      return (
        trx.invoiceNumber.toLowerCase().includes(q) ||
        trx.customerName.toLowerCase().includes(q) ||
        trx.cashierName.toLowerCase().includes(q) ||
        trx.items.some((item) => item.name.toLowerCase().includes(q))
      );
    });
  }, [transactions, searchQuery, methodFilter, statusFilter]);

  const completedTotal = useMemo(
    () =>
      filteredTransactions
        .filter((t) => t.status === 'Selesai')
        .reduce((sum, t) => sum + t.total, 0),
    [filteredTransactions]
  );

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-[1440px] mx-auto w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-[24px] sm:text-[28px] font-bold text-[#16324F] leading-tight">
            Riwayat Transaksi &amp; Struk
          </h1>
          <p className="text-sm text-[#526171] mt-0.5">
            Daftar transaksi penjualan konter, cetak ulang struk, dan audit pembatalan (void).
          </p>
        </div>
        <div className="px-4 py-2.5 rounded-[10px] bg-white border border-[#AAB7C4] text-right">
          <div className="text-sm text-[#526171]">Total Nominal Tersaring (Selesai)</div>
          <div className="text-[20px] font-bold text-[#16324F] tnum">
            {formatRupiah(completedTotal)}
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-[#AAB7C4] rounded-[10px] p-4 flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            className="w-5 h-5 text-[#526171] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nomor invoice, nama pelanggan, kasir, atau nama onderdil..."
            className="w-full min-h-[48px] pl-11 pr-10 rounded-[10px] bg-white border border-[#AAB7C4] text-base text-[#17212B] placeholder-[#526171]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="min-w-[48px] min-h-[48px] absolute right-0 top-0 flex items-center justify-center text-[#526171]"
              aria-label="Hapus pencarian"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Filter metode pembayaran"
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value as 'Semua' | PaymentMethod)}
            className="min-h-[48px] px-3.5 rounded-[10px] bg-white border border-[#AAB7C4] text-base font-medium text-[#17212B]"
          >
            <option value="Semua">Metode: Semua</option>
            <option value="Tunai">Tunai</option>
            <option value="QRIS">QRIS</option>
            <option value="Debit / EDC">Debit / EDC</option>
            <option value="Transfer Bank">Transfer Bank</option>
          </select>

          <select
            aria-label="Filter status transaksi"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'Semua' | TransactionStatus)}
            className="min-h-[48px] px-3.5 rounded-[10px] bg-white border border-[#AAB7C4] text-base font-medium text-[#17212B]"
          >
            <option value="Semua">Status: Semua</option>
            <option value="Selesai">Status: Selesai</option>
            <option value="Void">Status: Void</option>
          </select>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white border border-[#AAB7C4] rounded-[10px] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-[#16324F] text-white text-sm font-bold uppercase tracking-wide">
                <th className="py-3.5 px-4 whitespace-nowrap">No. Invoice</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Waktu</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Pelanggan</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Kasir</th>
                <th className="py-3.5 px-4 whitespace-nowrap text-right">Item</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Metode</th>
                <th className="py-3.5 px-4 whitespace-nowrap text-right">Total</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Status</th>
                <th className="py-3.5 px-4 whitespace-nowrap text-right">Struk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#AAB7C4]">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 px-4 text-center text-base text-[#526171]">
                    Belum ada transaksi yang sesuai dengan filter.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((trx) => {
                  const totalQty = trx.items.reduce((sum, i) => sum + i.quantity, 0);
                  return (
                    <tr
                      key={trx.id}
                      className="min-h-[56px] hover:bg-[#F5F7FA] transition-colors"
                    >
                      <td className="py-3 px-4 align-middle whitespace-nowrap text-base font-bold text-[#16324F] tnum">
                        {trx.invoiceNumber}
                      </td>
                      <td className="py-3 px-4 align-middle whitespace-nowrap text-sm text-[#526171] tnum">
                        {formatDateTime(trx.timestamp)}
                      </td>
                      <td className="py-3 px-4 align-middle text-base font-semibold text-[#17212B]">
                        {trx.customerName}
                      </td>
                      <td className="py-3 px-4 align-middle whitespace-nowrap text-base text-[#17212B]">
                        {trx.cashierName}
                      </td>
                      <td className="py-3 px-4 align-middle text-right whitespace-nowrap text-base text-[#17212B] tnum">
                        {totalQty} pcs
                      </td>
                      <td className="py-3 px-4 align-middle whitespace-nowrap text-base font-medium text-[#17212B]">
                        {trx.paymentMethod}
                      </td>
                      <td className="py-3 px-4 align-middle text-right whitespace-nowrap text-base font-bold text-[#16324F] tnum">
                        {formatRupiah(trx.total)}
                      </td>
                      <td className="py-3 px-4 align-middle whitespace-nowrap">
                        <TransactionStatusBadge status={trx.status} />
                      </td>
                      <td className="py-3 px-4 align-middle text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onSelectTransaction(trx)}
                          className="min-h-[48px] px-4 rounded-[10px] bg-white border border-[#AAB7C4] hover:border-[#245477] hover:bg-[#EDF4FF] text-[#16324F] text-sm font-semibold inline-flex items-center gap-1.5 transition-colors"
                        >
                          <FileText className="w-4 h-4" aria-hidden="true" />
                          <span>Lihat Struk</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
