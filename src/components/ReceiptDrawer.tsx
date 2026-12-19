import { AlertTriangle, Printer, RotateCcw, X } from 'lucide-react';
import { useState } from 'react';
import type { Transaction, UserRole } from '../types/retail';
import { formatDateTime, formatRupiah } from '../utils/format';
import { TransactionStatusBadge } from './StatusBadge';

interface ReceiptDrawerProps {
  transaction: Transaction;
  role: UserRole;
  isJustCompleted?: boolean;
  onClose: () => void;
  onVoidTransaction: (transactionId: string, reason: string) => void;
  onStartNewTransaction?: () => void;
}

export function ReceiptDrawer({
  transaction,
  role,
  isJustCompleted = false,
  onClose,
  onVoidTransaction,
  onStartNewTransaction,
}: ReceiptDrawerProps) {
  const [confirmVoidOpen, setConfirmVoidOpen] = useState(false);
  const [voidReason, setVoidReason] = useState('Kesalahan input item oleh kasir');

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#001D37]/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-drawer-title"
    >
      <div className="w-full max-w-[480px] h-full bg-white border-l border-[#AAB7C4] rounded-l-[14px] floating-surface flex flex-col overflow-hidden">
        {/* Drawer Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-[#16324F] text-white shrink-0">
          <div>
            <h2 id="receipt-drawer-title" className="text-[20px] font-bold leading-tight">
              {isJustCompleted ? 'Transaksi Berhasil' : 'Detail Struk Transaksi'}
            </h2>
            <p className="text-sm text-[#AEC9ED] tnum mt-0.5">{transaction.invoiceNumber}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[48px] min-h-[48px] -mr-2 flex items-center justify-center rounded-[10px] text-white hover:bg-[#245477] transition-colors"
            aria-label="Tutup panel struk"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Scrollable Printable Receipt Body */}
        <div className="flex-1 overflow-y-auto p-6 bg-[#F5F7FA]">
          <div
            id="printable-receipt"
            className="bg-white border border-[#AAB7C4] rounded-[10px] p-5 space-y-5"
          >
            {/* Store & Invoice Header */}
            <div className="text-center border-b border-[#AAB7C4] pb-4 space-y-1">
              <div className="text-[20px] font-bold text-[#16324F]">
                VELOCE BICYCLE PARTS
              </div>
              <div className="text-sm text-[#526171]">
                Jl. Raya Serpong KM 8 No. 42 · Telp (021) 538-9104
              </div>
              <div className="pt-2 flex items-center justify-center">
                <TransactionStatusBadge status={transaction.status} />
              </div>
            </div>

            {/* Metadata Grid */}
            <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-sm border-b border-[#AAB7C4] pb-4">
              <div>
                <span className="text-[#526171] block">No. Invoice</span>
                <span className="font-semibold text-[#17212B] tnum">
                  {transaction.invoiceNumber}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[#526171] block">Waktu</span>
                <span className="font-semibold text-[#17212B] tnum">
                  {formatDateTime(transaction.timestamp)}
                </span>
              </div>
              <div>
                <span className="text-[#526171] block">Kasir</span>
                <span className="font-semibold text-[#17212B]">{transaction.cashierName}</span>
              </div>
              <div className="text-right">
                <span className="text-[#526171] block">Pelanggan</span>
                <span className="font-semibold text-[#17212B]">{transaction.customerName}</span>
              </div>
            </div>

            {/* Itemized List */}
            <div className="space-y-3 border-b border-[#AAB7C4] pb-4">
              <div className="text-sm font-bold text-[#16324F] uppercase tracking-wide">
                Rincian Onderdil
              </div>
              {transaction.items.map((item) => (
                <div key={item.partId} className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-base font-semibold text-[#17212B] leading-snug">
                      {item.name}
                    </div>
                    <div className="text-sm text-[#526171] tnum">
                      {item.sku} · {item.quantity} x {formatRupiah(item.hargaJual)}
                    </div>
                  </div>
                  <div className="text-base font-bold text-[#16324F] tnum whitespace-nowrap shrink-0">
                    {formatRupiah(item.subtotal)}
                  </div>
                </div>
              ))}
            </div>

            {/* Totals Breakdown */}
            <div className="space-y-2 text-base">
              <div className="flex justify-between gap-4">
                <span className="text-[#526171]">Subtotal Onderdil</span>
                <span className="font-semibold text-[#17212B] tnum">
                  {formatRupiah(transaction.subtotal)}
                </span>
              </div>
              {transaction.jasaPasang > 0 && (
                <div className="flex justify-between gap-4">
                  <span className="text-[#526171]">Jasa Pasang Mekanik</span>
                  <span className="font-semibold text-[#17212B] tnum">
                    {formatRupiah(transaction.jasaPasang)}
                  </span>
                </div>
              )}
              {(transaction.promoEventDiscount ?? 0) > 0 && (
                <div className="flex justify-between gap-4">
                  <span className="text-[#12623A]">Promo {transaction.promoEventName}</span>
                  <span className="font-semibold text-[#12623A] tnum">
                    -{formatRupiah(transaction.promoEventDiscount ?? 0)}
                  </span>
                </div>
              )}
              {transaction.diskon - (transaction.promoEventDiscount ?? 0) > 0 && (
                <div className="flex justify-between gap-4">
                  <span className="text-[#12623A]">Diskon</span>
                  <span className="font-semibold text-[#12623A] tnum">
                    -{formatRupiah(transaction.diskon - (transaction.promoEventDiscount ?? 0))}
                  </span>
                </div>
              )}
              {transaction.taxAmount > 0 && (
                <div className="flex justify-between gap-4">
                  <span className="text-[#526171]">PPN {transaction.taxRate}%</span>
                  <span className="font-semibold text-[#17212B] tnum">
                    +{formatRupiah(transaction.taxAmount)}
                  </span>
                </div>
              )}
              <div className="pt-2 border-t border-[#AAB7C4] flex justify-between gap-4 items-center">
                <span className="text-base font-bold text-[#16324F]">Total Pembayaran</span>
                <span className="text-[24px] font-bold text-[#16324F] tnum">
                  {formatRupiah(transaction.total)}
                </span>
              </div>
              <div className="pt-2 border-t border-[#AAB7C4] space-y-1 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-[#526171]">Metode Bayar</span>
                  <span className="font-semibold text-[#17212B]">
                    {transaction.paymentMethod}
                  </span>
                </div>
                {transaction.paymentReference && (
                  <div className="flex justify-between gap-4">
                    <span className="text-[#526171]">Referensi</span>
                    <span className="font-semibold text-[#17212B] tnum">
                      {transaction.paymentReference}
                    </span>
                  </div>
                )}
                <div className="flex justify-between gap-4">
                  <span className="text-[#526171]">Dibayar</span>
                  <span className="font-semibold text-[#17212B] tnum">
                    {formatRupiah(transaction.amountPaid)}
                  </span>
                </div>
                {transaction.paymentMethod === 'Tunai' && (
                  <div className="flex justify-between gap-4">
                    <span className="text-[#526171]">Kembalian</span>
                    <span className="font-semibold text-[#12623A] tnum">
                      {formatRupiah(transaction.changeAmount)}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Void Notice if Voided */}
            {transaction.status === 'Void' && transaction.voidReason && (
              <div className="p-3 rounded-[10px] bg-[#FDE8E7] border border-[#9E1B16] text-sm text-[#9E1B16]">
                <div className="font-bold">Transaksi Dibatalkan (Void)</div>
                <div>Alasan: {transaction.voidReason}</div>
              </div>
            )}

            <div className="text-center text-sm text-[#526171] pt-2 border-t border-[#AAB7C4]">
              Garansi pemasangan mekanik 7 hari dengan bukti struk ini.
            </div>
          </div>

          {/* Void Confirmation Inline Box */}
          {confirmVoidOpen && transaction.status === 'Selesai' && (
            <div className="mt-4 p-4 rounded-[10px] bg-white border border-[#9E1B16] space-y-3">
              <div className="flex items-start gap-2.5 text-[#9E1B16]">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="text-base font-bold">Konfirmasi Void Transaksi</div>
                  <p className="text-sm">
                    Stok onderdil pada struk ini akan dikembalikan otomatis ke inventaris.
                  </p>
                </div>
              </div>
              <div>
                <label htmlFor="void-reason" className="block text-sm font-semibold text-[#17212B] mb-1">
                  Alasan Pembatalan
                </label>
                <input
                  id="void-reason"
                  type="text"
                  value={voidReason}
                  onChange={(e) => setVoidReason(e.target.value)}
                  className="w-full min-h-[48px] px-3 rounded-[10px] border border-[#AAB7C4] bg-white text-base text-[#17212B]"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmVoidOpen(false)}
                  className="flex-1 min-h-[48px] px-4 rounded-[10px] bg-white border border-[#AAB7C4] text-[#16324F] text-base font-semibold"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onVoidTransaction(
                      transaction.id,
                      voidReason.trim() || 'Dibatalkan oleh pengguna'
                    );
                    setConfirmVoidOpen(false);
                  }}
                  className="flex-1 min-h-[48px] px-4 rounded-[10px] bg-[#FDE8E7] border border-[#9E1B16] text-[#9E1B16] text-base font-bold"
                >
                  Ya, Void Struk
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Drawer Footer Actions */}
        <div className="p-4 bg-white border-t border-[#AAB7C4] space-y-2.5 shrink-0">
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex-1 min-h-[48px] px-4 rounded-[10px] bg-white border border-[#AAB7C4] hover:border-[#245477] hover:bg-[#F5F7FA] text-[#16324F] text-base font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <Printer className="w-5 h-5" aria-hidden="true" />
              <span>Cetak Struk</span>
            </button>

            {transaction.status === 'Selesai' && role === 'manajer' && !confirmVoidOpen && (
              <button
                type="button"
                onClick={() => setConfirmVoidOpen(true)}
                className="min-h-[48px] px-4 rounded-[10px] bg-[#FDE8E7] border border-[#9E1B16] text-[#9E1B16] text-base font-semibold flex items-center justify-center gap-2 hover:bg-[#fbd5d3] transition-colors"
              >
                <RotateCcw className="w-5 h-5" aria-hidden="true" />
                <span>Void</span>
              </button>
            )}
          </div>

          {isJustCompleted && onStartNewTransaction && (
            <button
              type="button"
              onClick={onStartNewTransaction}
              className="w-full min-h-[48px] px-6 rounded-[10px] bg-[#F59A23] hover:bg-[#E28A18] active:bg-[#CF7B0F] text-[#17212B] text-base font-bold transition-colors"
            >
              Transaksi Baru
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
