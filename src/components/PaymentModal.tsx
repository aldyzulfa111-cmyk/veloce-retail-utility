import { Banknote, Check, CreditCard, Landmark, QrCode, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { PaymentMethod } from '../types/retail';
import { formatRupiah } from '../utils/format';
import { DebitPanel } from './payment/DebitPanel';
import { QrisPanel } from './payment/QrisPanel';
import { TransferPanel } from './payment/TransferPanel';

interface PaymentModalProps {
  totalAmount: number;
  subtotalBeforeTax: number;
  taxEnabled: boolean;
  taxRate: number;
  taxAmount: number;
  onToggleTax: (enabled: boolean) => void;
  onChangeTaxRate: (rate: number) => void;
  itemCount: number;
  customerName: string;
  onClose: () => void;
  onConfirmPayment: (
    method: PaymentMethod,
    amountPaid: number,
    changeAmount: number,
    paymentReference?: string
  ) => void;
}

const PAYMENT_METHODS: Array<{
  id: PaymentMethod;
  label: string;
  icon: typeof Banknote;
}> = [
  { id: 'Tunai', label: 'Tunai', icon: Banknote },
  { id: 'QRIS', label: 'QRIS', icon: QrCode },
  { id: 'Debit / EDC', label: 'Debit / EDC', icon: CreditCard },
  { id: 'Transfer Bank', label: 'Transfer', icon: Landmark },
];

export function PaymentModal({
  totalAmount,
  subtotalBeforeTax,
  taxEnabled,
  taxRate,
  taxAmount,
  onToggleTax,
  onChangeTaxRate,
  itemCount,
  customerName,
  onClose,
  onConfirmPayment,
}: PaymentModalProps) {
  const [method, setMethod] = useState<PaymentMethod>('Tunai');
  const [cashInput, setCashInput] = useState<string>(String(totalAmount));
  const [verifiedReference, setVerifiedReference] = useState<string | null>(null);

  useEffect(() => {
    setCashInput(String(totalAmount));
    setVerifiedReference(null);
  }, [totalAmount]);

  const parsedCash = Number(cashInput.replace(/[^0-9]/g, '')) || 0;
  const effectivePaid = method === 'Tunai' ? parsedCash : totalAmount;
  const changeAmount = method === 'Tunai' ? Math.max(0, effectivePaid - totalAmount) : 0;
  const isSufficient = method !== 'Tunai' || effectivePaid >= totalAmount;
  const canFinish = method === 'Tunai' ? isSufficient : verifiedReference !== null;

  const quickDenominations = [
    { label: 'Uang Pas', value: totalAmount },
    { label: 'Rp 100.000', value: 100000 },
    { label: 'Rp 200.000', value: 200000 },
    { label: 'Rp 500.000', value: 500000 },
    { label: 'Rp 1.000.000', value: 1000000 },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#001D37]/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-modal-title"
    >
      <div className="w-full max-w-[540px] bg-white border border-[#AAB7C4] rounded-[14px] floating-surface overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-[#16324F] text-white">
          <div>
            <h2 id="payment-modal-title" className="text-[20px] font-bold leading-tight">
              Pembayaran Transaksi
            </h2>
            <p className="text-sm text-[#AEC9ED] mt-0.5 tnum">
              {customerName} · {itemCount} Item
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[48px] min-h-[48px] -mr-2 flex items-center justify-center rounded-[10px] text-white hover:bg-[#245477] transition-colors"
            aria-label="Tutup jendela pembayaran"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          {/* PPN */}
          <div className="p-4 rounded-[10px] bg-white border border-[#AAB7C4] space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-base font-semibold text-[#17212B]">PPN</div>
                <div className="text-sm text-[#526171] tnum">
                  Dasar {formatRupiah(subtotalBeforeTax)}
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <label htmlFor="tax-rate" className="sr-only">
                  Tarif PPN dalam persen
                </label>
                <div className="relative">
                  <input
                    id="tax-rate"
                    type="text"
                    inputMode="numeric"
                    value={taxRate === 0 ? '' : String(taxRate)}
                    onChange={(e) => {
                      const raw = Number(e.target.value.replace(/[^0-9]/g, '')) || 0;
                      onChangeTaxRate(Math.min(100, raw));
                    }}
                    placeholder="0"
                    className="w-16 min-h-[48px] pl-3 pr-7 rounded-[10px] bg-white border border-[#AAB7C4] text-right text-base font-semibold text-[#17212B] tnum"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#526171]"
                  >
                    %
                  </span>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={taxEnabled}
                  aria-label="Aktifkan PPN"
                  onClick={() => onToggleTax(!taxEnabled)}
                  className="min-h-[48px] px-0.5 flex items-center rounded-[10px]"
                >
                  <span
                    className={`relative block w-14 h-8 rounded-full border transition-colors ${
                      taxEnabled
                        ? 'bg-[#16324F] border-[#16324F]'
                        : 'bg-[#F5F7FA] border-[#AAB7C4]'
                    }`}
                  >
                    <span
                      className={`absolute top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-white border border-[#AAB7C4] transition-[left] duration-150 ${
                        taxEnabled ? 'left-7' : 'left-1'
                      }`}
                    />
                  </span>
                </button>
              </div>
            </div>

            {taxEnabled && (
              <div className="flex justify-between gap-4 pt-3 border-t border-[#AAB7C4] text-base">
                <span className="text-[#526171]">PPN {taxRate}%</span>
                <span className="font-semibold text-[#17212B] tnum">
                  +{formatRupiah(taxAmount)}
                </span>
              </div>
            )}
          </div>

          {/* Total Tagihan */}
          <div className="p-4 rounded-[10px] bg-[#F5F7FA] border border-[#AAB7C4] flex items-center justify-between gap-4">
            <div>
              <span className="block text-base font-semibold text-[#526171]">Total Tagihan</span>
              {taxEnabled && taxAmount > 0 && (
                <span className="block text-sm text-[#526171]">Termasuk PPN {taxRate}%</span>
              )}
            </div>
            <span className="text-[28px] font-bold text-[#16324F] tnum">
              {formatRupiah(totalAmount)}
            </span>
          </div>

          {/* Payment Method Selector */}
          <div className="space-y-2.5">
            <div className="text-sm font-semibold text-[#17212B]">Pilih Metode Pembayaran</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {PAYMENT_METHODS.map((pm) => {
                const Icon = pm.icon;
                const active = method === pm.id;
                return (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => {
                      setVerifiedReference(null);
                      setMethod(pm.id);
                      if (pm.id === 'Tunai' && parsedCash < totalAmount) {
                        setCashInput(String(totalAmount));
                      }
                    }}
                    className={`min-h-[56px] px-3 py-2 rounded-[10px] border flex flex-col items-center justify-center gap-1 text-sm font-semibold transition-colors ${
                      active
                        ? 'bg-[#16324F] text-white border-[#16324F]'
                        : 'bg-white text-[#16324F] border-[#AAB7C4] hover:border-[#245477] hover:bg-[#F5F7FA]'
                    }`}
                  >
                    <Icon className="w-5 h-5" aria-hidden="true" />
                    <span className="whitespace-nowrap">{pm.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cash Controls */}
          {method === 'Tunai' ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="cash-received" className="block text-sm font-semibold text-[#17212B]">
                  Nominal Uang Diterima (Rp)
                </label>
                <input
                  id="cash-received"
                  type="text"
                  inputMode="numeric"
                  value={cashInput}
                  onChange={(e) => setCashInput(e.target.value.replace(/[^0-9]/g, ''))}
                  className="w-full min-h-[48px] px-4 rounded-[10px] bg-white border border-[#AAB7C4] text-[20px] font-bold text-[#16324F] tnum"
                  placeholder="0"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {quickDenominations.map((denom) => (
                  <button
                    key={denom.label}
                    type="button"
                    onClick={() => setCashInput(String(denom.value))}
                    className={`min-h-[48px] px-3 rounded-[10px] border text-sm font-semibold tnum transition-colors ${
                      parsedCash === denom.value
                        ? 'bg-[#E3EFFF] border-[#245477] text-[#16324F]'
                        : 'bg-white border-[#AAB7C4] text-[#16324F] hover:bg-[#F5F7FA]'
                    }`}
                  >
                    {denom.label}
                  </button>
                ))}
              </div>

              <div
                className={`p-4 rounded-[10px] border flex items-center justify-between gap-4 ${
                  isSufficient
                    ? 'bg-[#DDF3E6] border-[#12623A] text-[#12623A]'
                    : 'bg-[#FDE8E7] border-[#9E1B16] text-[#9E1B16]'
                }`}
              >
                <span className="text-base font-semibold">
                  {isSufficient ? 'Kembalian Tunai' : 'Nominal Kurang'}
                </span>
                <span className="text-[24px] font-bold tnum">
                  {isSufficient
                    ? formatRupiah(changeAmount)
                    : formatRupiah(totalAmount - effectivePaid)}
                </span>
              </div>
            </div>
          ) : method === 'QRIS' ? (
            <QrisPanel totalAmount={totalAmount} onVerified={setVerifiedReference} />
          ) : method === 'Debit / EDC' ? (
            <DebitPanel
              totalAmount={totalAmount}
              onVerified={setVerifiedReference}
              onInvalidated={() => setVerifiedReference(null)}
            />
          ) : (
            <TransferPanel
              totalAmount={totalAmount}
              onVerified={setVerifiedReference}
              onInvalidated={() => setVerifiedReference(null)}
            />
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#F5F7FA] border-t border-[#AAB7C4] flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] px-5 rounded-[10px] bg-white border border-[#AAB7C4] text-[#16324F] text-base font-semibold hover:bg-[#F5F7FA] hover:border-[#245477] transition-colors"
          >
            Kembali
          </button>
          <button
            type="button"
            disabled={!canFinish}
            onClick={() =>
              onConfirmPayment(method, effectivePaid, changeAmount, verifiedReference ?? undefined)
            }
            className="flex-1 min-h-[48px] px-6 rounded-[10px] bg-[#F59A23] hover:bg-[#E28A18] active:bg-[#CF7B0F] disabled:bg-[#E2E7EC] disabled:text-[#526171] text-[#17212B] text-base font-bold flex items-center justify-center gap-2 transition-colors"
          >
            <Check className="w-5 h-5" aria-hidden="true" />
            <span>Selesai Transaksi</span>
          </button>
        </div>
      </div>
    </div>
  );
}
