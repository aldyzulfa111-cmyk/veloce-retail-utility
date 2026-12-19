import { Pencil, Plus, Search, ShieldCheck, UserRound, Users, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { Cashier, CashierInput, UserRole } from '../types/retail';

interface CashierScreenProps {
  cashiers: Cashier[];
  activeCashierId: string;
  onAddCashier: (input: CashierInput) => void;
  onUpdateCashier: (id: string, input: CashierInput) => void;
  onToggleCashier: (id: string) => void;
}

export function nextCashierCode(cashiers: Cashier[]): string {
  const numbers = cashiers
    .map((item) => /^KSR-(\d+)$/.exec(item.code))
    .filter((match): match is RegExpExecArray => match !== null)
    .map((match) => Number(match[1]));

  const next = numbers.length > 0 ? Math.max(...numbers) + 1 : 1;
  return `KSR-${String(next).padStart(2, '0')}`;
}

export function validateCashierInput(
  input: CashierInput,
  cashiers: Cashier[],
  editingId?: string
): Partial<Record<'name' | 'code', string>> {
  const errors: Partial<Record<'name' | 'code', string>> = {};
  const code = input.code.trim().toUpperCase();

  if (input.name.trim().length < 3) {
    errors.name = 'Nama minimal 3 karakter.';
  }

  if (!code) {
    errors.code = 'Kode wajib diisi.';
  } else if (!/^[A-Z0-9-]{2,10}$/.test(code)) {
    errors.code = 'Kode 2 sampai 10 karakter, hanya huruf, angka, atau tanda hubung.';
  } else if (
    cashiers.some((item) => item.id !== editingId && item.code.toUpperCase() === code)
  ) {
    errors.code = 'Kode ini sudah dipakai kasir lain.';
  }

  return errors;
}

function roleLabel(role: UserRole): string {
  return role === 'manajer' ? 'Manajer' : 'Kasir';
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

interface CashierFormModalProps {
  cashiers: Cashier[];
  editing: Cashier | null;
  onClose: () => void;
  onSubmit: (input: CashierInput) => void;
}

function CashierFormModal({ cashiers, editing, onClose, onSubmit }: CashierFormModalProps) {
  const [name, setName] = useState(editing?.name ?? '');
  const [code, setCode] = useState(editing?.code ?? nextCashierCode(cashiers));
  const [role, setRole] = useState<UserRole>(editing?.role ?? 'kasir');
  const [nameTouched, setNameTouched] = useState(false);
  const [codeTouched, setCodeTouched] = useState(false);

  const errors = validateCashierInput({ name, code, role }, cashiers, editing?.id);
  const isValid = Object.keys(errors).length === 0;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNameTouched(true);
    setCodeTouched(true);
    if (!isValid) return;
    onSubmit({ name: name.trim(), code: code.trim().toUpperCase(), role });
  };

  const fieldClass = (hasError: boolean) =>
    `w-full min-h-[48px] px-3.5 rounded-[10px] border text-base text-[#17212B] bg-white ${
      hasError ? 'border-[#9E1B16]' : 'border-[#AAB7C4]'
    }`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#001D37]/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cashier-form-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-[480px] bg-white border border-[#AAB7C4] rounded-[14px] floating-surface overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 bg-[#16324F] text-white">
          <h2 id="cashier-form-title" className="text-[20px] font-bold leading-tight">
            {editing ? 'Edit Data Kasir' : 'Tambah Kasir Baru'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[48px] min-h-[48px] -mr-2 flex items-center justify-center rounded-[10px] hover:bg-[#245477] transition-colors"
            aria-label="Tutup form kasir"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label htmlFor="cashier-name" className="block text-sm font-semibold text-[#17212B] mb-1">
              Nama Lengkap *
            </label>
            <input
              id="cashier-name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              onBlur={() => setNameTouched(true)}
              placeholder="Contoh: Sinta Maharani"
              className={fieldClass(nameTouched && Boolean(errors.name))}
            />
            {nameTouched && errors.name && (
              <p className="text-sm text-[#9E1B16] mt-1">{errors.name}</p>
            )}
          </div>

          <div>
            <label htmlFor="cashier-code" className="block text-sm font-semibold text-[#17212B] mb-1">
              Kode Kasir *
            </label>
            <input
              id="cashier-code"
              type="text"
              value={code}
              onChange={(event) => setCode(event.target.value.toUpperCase())}
              onBlur={() => setCodeTouched(true)}
              placeholder="KSR-03"
              className={`${fieldClass(codeTouched && Boolean(errors.code))} tnum tracking-wide`}
            />
            {codeTouched && errors.code ? (
              <p className="text-sm text-[#9E1B16] mt-1">{errors.code}</p>
            ) : (
              <p className="text-sm text-[#526171] mt-1">
                Dipakai untuk membedakan kasir dengan nama mirip.
              </p>
            )}
          </div>

          <div>
            <label htmlFor="cashier-role" className="block text-sm font-semibold text-[#17212B] mb-1">
              Peran
            </label>
            <select
              id="cashier-role"
              value={role}
              onChange={(event) => setRole(event.target.value as UserRole)}
              className={`${fieldClass(false)} bg-white`}
            >
              <option value="kasir">Kasir</option>
              <option value="manajer">Manajer</option>
            </select>
          </div>

          <p className="text-sm text-[#526171] leading-snug">
            Kasir baru langsung aktif. Peran di sini hanya keterangan data, bukan pengatur akses
            layar.
          </p>
        </div>

        <div className="px-6 py-4 bg-[#F5F7FA] border-t border-[#AAB7C4] flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] px-5 rounded-[10px] bg-white border border-[#AAB7C4] text-[#16324F] text-base font-semibold hover:bg-[#F5F7FA] hover:border-[#245477] transition-colors"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={!isValid}
            className="flex-1 min-h-[48px] px-6 rounded-[10px] bg-[#F59A23] hover:bg-[#E28A18] active:bg-[#CF7B0F] disabled:bg-[#E2E7EC] disabled:text-[#526171] text-[#17212B] text-base font-bold transition-colors"
          >
            {editing ? 'Simpan Perubahan' : 'Simpan Kasir'}
          </button>
        </div>
      </form>
    </div>
  );
}

export function CashierScreen({
  cashiers,
  activeCashierId,
  onAddCashier,
  onUpdateCashier,
  onToggleCashier,
}: CashierScreenProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Cashier | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<Cashier | null>(null);

  const activeCount = cashiers.filter((item) => item.isActive).length;
  const managerCount = cashiers.filter((item) => item.role === 'manajer').length;
  const query = searchQuery.trim().toLowerCase();

  const filtered = cashiers.filter(
    (item) =>
      !query ||
      item.name.toLowerCase().includes(query) ||
      item.code.toLowerCase().includes(query)
  );

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (cashier: Cashier) => {
    setEditing(cashier);
    setFormOpen(true);
  };

  const handleSubmit = (input: CashierInput) => {
    if (editing) {
      onUpdateCashier(editing.id, input);
    } else {
      onAddCashier(input);
    }
    setFormOpen(false);
    setEditing(null);
  };

  const isDeactivateBlocked = (cashier: Cashier) =>
    cashier.isActive && (cashier.id === activeCashierId || activeCount <= 1);

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-[1440px] mx-auto w-full">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[24px] sm:text-[28px] font-bold text-[#16324F] leading-tight">
            Manajemen Kasir
          </h1>
          <p className="text-sm text-[#526171] mt-0.5">
            Kelola siapa yang bisa bertugas di meja kasir dan siapa yang memegang peran manajer.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="min-h-[48px] px-5 rounded-[10px] bg-[#F59A23] hover:bg-[#E28A18] active:bg-[#CF7B0F] text-[#17212B] text-base font-bold flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
        >
          <Plus className="w-5 h-5" aria-hidden="true" />
          <span>Tambah Kasir</span>
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="p-4 rounded-[10px] bg-white border border-[#AAB7C4]">
          <div className="text-sm font-medium text-[#526171] flex items-center gap-1.5">
            <Users className="w-4 h-4" aria-hidden="true" />
            Total kasir
          </div>
          <div className="text-[32px] font-bold text-[#16324F] leading-tight mt-1 tnum">
            {cashiers.length}
          </div>
        </div>
        <div className="p-4 rounded-[10px] bg-white border border-[#AAB7C4]">
          <div className="text-sm font-medium text-[#12623A] flex items-center gap-1.5">
            <UserRound className="w-4 h-4" aria-hidden="true" />
            Aktif
          </div>
          <div className="text-[32px] font-bold text-[#12623A] leading-tight mt-1 tnum">
            {activeCount}
          </div>
        </div>
        <div className="p-4 rounded-[10px] bg-white border border-[#AAB7C4]">
          <div className="text-sm font-medium text-[#526171] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            Manajer
          </div>
          <div className="text-[32px] font-bold text-[#16324F] leading-tight mt-1 tnum">
            {managerCount}
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#AAB7C4] rounded-[10px] p-4">
        <div className="relative">
          <Search
            className="w-5 h-5 text-[#526171] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Cari nama atau kode kasir"
            className="w-full min-h-[48px] pl-11 pr-12 rounded-[10px] bg-white border border-[#AAB7C4] text-base text-[#17212B] placeholder-[#526171]"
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
      </div>

      <div className="bg-white border border-[#AAB7C4] rounded-[10px] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead>
              <tr className="bg-[#F5F7FA] border-b border-[#AAB7C4]">
                <th className="py-3 px-4 text-sm font-semibold text-[#526171]">Kode</th>
                <th className="py-3 px-4 text-sm font-semibold text-[#526171]">Nama</th>
                <th className="py-3 px-4 text-sm font-semibold text-[#526171]">Peran</th>
                <th className="py-3 px-4 text-sm font-semibold text-[#526171]">Status</th>
                <th className="py-3 px-4 text-sm font-semibold text-[#526171] text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#AAB7C4]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 px-4 text-center text-base text-[#526171]">
                    Tidak ada kasir yang cocok dengan pencarian.
                  </td>
                </tr>
              ) : (
                filtered.map((cashier) => {
                  const onDuty = cashier.id === activeCashierId;
                  const blocked = isDeactivateBlocked(cashier);
                  return (
                    <tr key={cashier.id} className="hover:bg-[#F5F7FA] transition-colors">
                      <td className="py-3 px-4 align-middle whitespace-nowrap text-base font-bold text-[#16324F] tnum">
                        {cashier.code}
                      </td>
                      <td className="py-3 px-4 align-middle">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-base font-semibold text-[#17212B]">
                            {cashier.name}
                          </span>
                          {onDuty && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#E3EFFF] text-[#16324F] text-sm font-semibold">
                              Sedang bertugas
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 align-middle whitespace-nowrap">
                        <span className="text-base text-[#17212B]">{roleLabel(cashier.role)}</span>
                      </td>
                      <td className="py-3 px-4 align-middle whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-sm font-semibold border ${
                            cashier.isActive
                              ? 'bg-[#DDF3E6] text-[#12623A] border-[#12623A]'
                              : 'bg-[#F5F7FA] text-[#526171] border-[#AAB7C4]'
                          }`}
                        >
                          {cashier.isActive ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td className="py-3 px-4 align-middle">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEdit(cashier)}
                            className="min-h-[48px] px-4 rounded-[10px] bg-white border border-[#AAB7C4] hover:border-[#245477] hover:bg-[#EDF4FF] text-[#16324F] text-sm font-semibold inline-flex items-center gap-1.5 transition-colors"
                          >
                            <Pencil className="w-4 h-4" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            disabled={blocked}
                            onClick={() => setConfirmTarget(cashier)}
                            className="min-h-[48px] px-4 rounded-[10px] bg-white border border-[#AAB7C4] hover:border-[#9E1B16] hover:bg-[#FDE8E7] text-[#9E1B16] text-sm font-semibold disabled:bg-[#E2E7EC] disabled:text-[#526171] disabled:border-[#AAB7C4] transition-colors"
                          >
                            {cashier.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-sm text-[#526171] leading-snug">
        Kasir yang sedang bertugas tidak bisa dinonaktifkan. Ganti kasir bertugas lewat panel di
        sidebar dulu. Kasir aktif terakhir juga tidak bisa dinonaktifkan.
      </p>

      {formOpen && (
        <CashierFormModal
          cashiers={cashiers}
          editing={editing}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          onSubmit={handleSubmit}
        />
      )}

      {confirmTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#001D37]/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cashier-confirm-title"
        >
          <div className="w-full max-w-[420px] bg-white border border-[#AAB7C4] rounded-[14px] floating-surface overflow-hidden">
            <div className="px-6 py-5 space-y-2">
              <h2 id="cashier-confirm-title" className="text-[20px] font-bold text-[#16324F]">
                {confirmTarget.isActive ? 'Nonaktifkan kasir ini?' : 'Aktifkan kasir ini?'}
              </h2>
              <p className="text-base text-[#17212B]">
                {confirmTarget.name}{' '}
                <span className="text-[#526171] tnum">({confirmTarget.code})</span>
              </p>
              <p className="text-sm text-[#526171] leading-snug">
                {confirmTarget.isActive
                  ? 'Kasir nonaktif hilang dari daftar pilihan kasir bertugas, tapi riwayat transaksinya tetap tersimpan.'
                  : 'Kasir ini akan muncul lagi di daftar pilihan kasir bertugas.'}
              </p>
            </div>
            <div className="px-6 py-4 bg-[#F5F7FA] border-t border-[#AAB7C4] flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                className="min-h-[48px] px-5 rounded-[10px] bg-white border border-[#AAB7C4] text-[#16324F] text-base font-semibold hover:bg-[#F5F7FA] hover:border-[#245477] transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onToggleCashier(confirmTarget.id);
                  setConfirmTarget(null);
                }}
                className={`flex-1 min-h-[48px] px-6 rounded-[10px] text-base font-bold transition-colors ${
                  confirmTarget.isActive
                    ? 'bg-[#9E1B16] hover:bg-[#871510] text-white'
                    : 'bg-[#F59A23] hover:bg-[#E28A18] text-[#17212B]'
                }`}
              >
                {confirmTarget.isActive ? 'Ya, Nonaktifkan' : 'Ya, Aktifkan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
