import { Check, X } from 'lucide-react';
import { useState } from 'react';
import type { Cashier } from '../types/retail';

interface ActiveCashierPanelProps {
  cashiers: Cashier[];
  activeCashier: Cashier;
  onSelectCashier: (id: string) => void;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function roleLabel(role: Cashier['role']): string {
  return role === 'manajer' ? 'Manajer' : 'Kasir';
}

export function ActiveCashierPanel({
  cashiers,
  activeCashier,
  onSelectCashier,
}: ActiveCashierPanelProps) {
  const [open, setOpen] = useState(false);
  const options = cashiers.filter((item) => item.isActive);

  return (
    <>
      <div className="px-4 py-4 border-t border-[#245477] space-y-2.5">
        <div className="text-sm font-semibold text-[#AEC9ED]">Kasir Bertugas</div>
        <div className="flex items-center gap-3 rounded-[10px] bg-[#0E2338] border border-[#245477] px-3 py-3">
          <span className="w-10 h-10 shrink-0 rounded-[10px] bg-[#F59A23] text-[#17212B] flex items-center justify-center text-sm font-bold">
            {getInitials(activeCashier.name)}
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold text-white truncate">{activeCashier.name}</div>
            <div className="text-sm text-[#AEC9ED] truncate tnum">
              {activeCashier.code} · {roleLabel(activeCashier.role)}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="min-h-[48px] px-3 rounded-[10px] border border-[#245477] text-[#D2E4FF] text-sm font-semibold hover:bg-[#1E4063] transition-colors"
          >
            Ganti
          </button>
        </div>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#001D37]/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="active-cashier-title"
        >
          <div className="w-full max-w-[420px] bg-white border border-[#AAB7C4] rounded-[14px] floating-surface overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 bg-[#16324F] text-white">
              <div>
                <h2 id="active-cashier-title" className="text-[20px] font-bold leading-tight">
                  Pilih Kasir Bertugas
                </h2>
                <p className="text-sm text-[#AEC9ED] mt-0.5">
                  Nama ini dipakai pada transaksi berikutnya
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="min-w-[48px] min-h-[48px] -mr-2 flex items-center justify-center rounded-[10px] hover:bg-[#245477] transition-colors"
                aria-label="Tutup pilihan kasir"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-4 space-y-2 max-h-[60vh] overflow-y-auto">
              {options.length === 0 ? (
                <p className="text-sm text-[#526171]">
                  Belum ada kasir aktif. Aktifkan kasir dari halaman Manajemen Kasir.
                </p>
              ) : (
                options.map((item) => {
                  const selected = item.id === activeCashier.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectCashier(item.id);
                        setOpen(false);
                      }}
                      className={`w-full min-h-[56px] px-3.5 rounded-[10px] border flex items-center gap-3 text-left transition-colors ${
                        selected
                          ? 'bg-[#EDF4FF] border-[#245477]'
                          : 'bg-white border-[#AAB7C4] hover:bg-[#F5F7FA] hover:border-[#245477]'
                      }`}
                    >
                      <span
                        className={`w-10 h-10 shrink-0 rounded-[10px] flex items-center justify-center text-sm font-bold ${
                          selected
                            ? 'bg-[#16324F] text-white'
                            : 'bg-[#F5F7FA] text-[#16324F] border border-[#AAB7C4]'
                        }`}
                      >
                        {getInitials(item.name)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-base font-semibold text-[#17212B] truncate">
                          {item.name}
                        </span>
                        <span className="block text-sm text-[#526171] tnum">
                          {item.code} · {roleLabel(item.role)}
                        </span>
                      </span>
                      {selected && (
                        <Check className="w-5 h-5 text-[#12623A] shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  );
                })
              )}
            </div>

            <div className="px-4 py-4 bg-[#F5F7FA] border-t border-[#AAB7C4]">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="min-h-[48px] px-5 rounded-[10px] bg-white border border-[#AAB7C4] text-[#16324F] text-base font-semibold hover:bg-[#F5F7FA] hover:border-[#245477] transition-colors"
              >
                Kembali
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
