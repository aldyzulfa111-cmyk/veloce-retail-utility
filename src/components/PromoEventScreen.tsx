import { CalendarDays, CircleSlash, Pencil, Plus, Tag, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { PromoDiscountType, PromoEvent, PromoEventInput } from '../types/retail';
import { formatRupiah } from '../utils/format';

interface PromoEventScreenProps {
  events: PromoEvent[];
  onAddEvent: (input: PromoEventInput) => void;
  onUpdateEvent: (id: string, input: PromoEventInput) => void;
  onToggleEvent: (id: string) => void;
}

export type PromoEventStatus = 'Berlaku hari ini' | 'Akan datang' | 'Berakhir' | 'Nonaktif';

function todayKey(): string {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

export function promoEventStatus(event: PromoEvent, today: string): PromoEventStatus {
  if (!event.isActive) return 'Nonaktif';
  if (event.endDate < today) return 'Berakhir';
  if (event.startDate > today) return 'Akan datang';
  return 'Berlaku hari ini';
}

export function validatePromoEventInput(
  input: PromoEventInput
): Partial<Record<'name' | 'discountValue' | 'endDate', string>> {
  const errors: Partial<Record<'name' | 'discountValue' | 'endDate', string>> = {};

  if (input.name.trim().length < 3) {
    errors.name = 'Nama event minimal 3 karakter.';
  }

  if (!Number.isFinite(input.discountValue) || input.discountValue <= 0) {
    errors.discountValue = 'Nilai diskon harus lebih dari 0.';
  } else if (input.discountType === 'persen' && input.discountValue > 100) {
    errors.discountValue = 'Persen maksimal 100.';
  }

  if (!input.startDate) {
    errors.endDate = 'Tanggal mulai wajib diisi.';
  } else if (!input.endDate) {
    errors.endDate = 'Tanggal selesai wajib diisi.';
  } else if (input.endDate < input.startDate) {
    errors.endDate = 'Tanggal selesai tidak boleh sebelum tanggal mulai.';
  }

  return errors;
}

function formatDateKey(value: string): string {
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) return value;
  return new Date(year, month - 1, day).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function discountLabel(event: PromoEvent): string {
  return event.discountType === 'persen'
    ? `${event.discountValue}%`
    : formatRupiah(event.discountValue);
}

const STATUS_STYLES: Record<PromoEventStatus, string> = {
  'Berlaku hari ini': 'bg-[#DDF3E6] text-[#12623A] border-[#12623A]',
  'Akan datang': 'bg-[#E3EFFF] text-[#16324F] border-[#245477]',
  Berakhir: 'bg-[#F5F7FA] text-[#526171] border-[#AAB7C4]',
  Nonaktif: 'bg-[#F5F7FA] text-[#526171] border-[#AAB7C4]',
};

interface PromoEventFormModalProps {
  editing: PromoEvent | null;
  onClose: () => void;
  onSubmit: (input: PromoEventInput) => void;
}

function PromoEventFormModal({ editing, onClose, onSubmit }: PromoEventFormModalProps) {
  const today = todayKey();
  const [name, setName] = useState(editing?.name ?? '');
  const [discountType, setDiscountType] = useState<PromoDiscountType>(
    editing?.discountType ?? 'persen'
  );
  const [discountValue, setDiscountValue] = useState(
    editing ? String(editing.discountValue) : ''
  );
  const [startDate, setStartDate] = useState(editing?.startDate ?? today);
  const [endDate, setEndDate] = useState(editing?.endDate ?? today);
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const parsedValue = Number(discountValue.replace(/[^0-9]/g, '')) || 0;
  const input: PromoEventInput = {
    name,
    discountType,
    discountValue: parsedValue,
    startDate,
    endDate,
  };
  const errors = validatePromoEventInput(input);
  const isValid = Object.keys(errors).length === 0;

  const showError = (field: keyof typeof errors) => touched[field] && errors[field];

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTouched({ name: true, discountValue: true, endDate: true });
    if (!isValid) return;
    onSubmit(input);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#001D37]/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="promo-form-title"
    >
      <div className="w-full max-w-[560px] bg-white border border-[#AAB7C4] rounded-[14px] floating-surface overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 bg-[#16324F] text-white">
          <div>
            <h2 id="promo-form-title" className="text-[20px] font-bold leading-tight">
              {editing ? 'Ubah Event Promo' : 'Buat Event Promo'}
            </h2>
            <p className="text-sm text-[#AEC9ED] mt-0.5">
              Event hanya bisa dipakai pada rentang tanggalnya
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[48px] min-h-[48px] -mr-2 flex items-center justify-center rounded-[10px] text-white hover:bg-[#245477] transition-colors"
            aria-label="Tutup formulir event"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          <div className="space-y-2">
            <label htmlFor="promo-name" className="block text-sm font-semibold text-[#17212B]">
              Nama event
            </label>
            <input
              id="promo-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => setTouched((prev) => ({ ...prev, name: true }))}
              placeholder="Contoh: Promo Gowes Sehat"
              aria-invalid={Boolean(showError('name'))}
              aria-describedby={showError('name') ? 'promo-name-error' : undefined}
              className="w-full min-h-[48px] px-4 rounded-[10px] bg-white border border-[#AAB7C4] text-base text-[#17212B]"
            />
            {showError('name') && (
              <p id="promo-name-error" className="text-sm font-medium text-[#9E1B16]">
                {errors.name}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <span className="block text-sm font-semibold text-[#17212B]">Jenis potongan</span>
            <div
              role="group"
              aria-label="Jenis potongan"
              className="inline-flex rounded-[10px] border border-[#AAB7C4] overflow-hidden bg-white"
            >
              {(['persen', 'nominal'] as PromoDiscountType[]).map((type) => (
                <button
                  key={type}
                  type="button"
                  aria-pressed={discountType === type}
                  onClick={() => {
                    setDiscountType(type);
                    setDiscountValue('');
                  }}
                  className={`min-h-[48px] px-5 text-sm font-semibold transition-colors ${
                    type === 'nominal' ? 'border-l border-[#AAB7C4]' : ''
                  } ${
                    discountType === type
                      ? 'bg-[#16324F] text-white'
                      : 'text-[#526171] hover:text-[#16324F]'
                  }`}
                >
                  {type === 'persen' ? 'Persen' : 'Nominal'}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="promo-value" className="block text-sm font-semibold text-[#17212B]">
              Nilai diskon
            </label>
            <div className="relative">
              <input
                id="promo-value"
                type="text"
                inputMode="numeric"
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value.replace(/[^0-9]/g, ''))}
                onBlur={() => setTouched((prev) => ({ ...prev, discountValue: true }))}
                placeholder="0"
                aria-invalid={Boolean(showError('discountValue'))}
                aria-describedby={showError('discountValue') ? 'promo-value-error' : undefined}
                className="w-full min-h-[48px] pl-4 pr-12 rounded-[10px] bg-white border border-[#AAB7C4] text-base font-semibold text-[#17212B] tnum"
              />
              <span
                aria-hidden="true"
                className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#526171]"
              >
                {discountType === 'persen' ? '%' : 'Rp'}
              </span>
            </div>
            {showError('discountValue') && (
              <p id="promo-value-error" className="text-sm font-medium text-[#9E1B16]">
                {errors.discountValue}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label htmlFor="promo-start" className="block text-sm font-semibold text-[#17212B]">
                Tanggal mulai
              </label>
              <input
                id="promo-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-[10px] bg-white border border-[#AAB7C4] text-base text-[#17212B] tnum"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="promo-end" className="block text-sm font-semibold text-[#17212B]">
                Tanggal selesai
              </label>
              <input
                id="promo-end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, endDate: true }))}
                aria-invalid={Boolean(showError('endDate'))}
                aria-describedby={showError('endDate') ? 'promo-end-error' : undefined}
                className="w-full min-h-[48px] px-4 rounded-[10px] bg-white border border-[#AAB7C4] text-base text-[#17212B] tnum"
              />
              {showError('endDate') && (
                <p id="promo-end-error" className="text-sm font-medium text-[#9E1B16]">
                  {errors.endDate}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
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
              {editing ? 'Simpan Perubahan' : 'Simpan Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function PromoEventScreen({
  events,
  onAddEvent,
  onUpdateEvent,
  onToggleEvent,
}: PromoEventScreenProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<PromoEvent | null>(null);
  const today = todayKey();

  const activeToday = events.filter((event) => promoEventStatus(event, today) === 'Berlaku hari ini');
  const upcoming = events.filter((event) => promoEventStatus(event, today) === 'Akan datang');
  const inactive = events.filter((event) => !event.isActive);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (event: PromoEvent) => {
    setEditing(event);
    setFormOpen(true);
  };

  const handleSubmit = (input: PromoEventInput) => {
    if (editing) {
      onUpdateEvent(editing.id, input);
    } else {
      onAddEvent(input);
    }
    setFormOpen(false);
    setEditing(null);
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-[1440px] mx-auto w-full">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[24px] sm:text-[28px] font-bold text-[#16324F] leading-tight">
            Event Promo
          </h1>
          <p className="text-sm text-[#526171] mt-0.5">
            Atur promo bertanggal yang bisa dipilih kasir saat transaksi.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="min-h-[48px] px-5 rounded-[10px] bg-[#F59A23] hover:bg-[#E28A18] active:bg-[#CF7B0F] text-[#17212B] text-base font-bold flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
        >
          <Plus className="w-5 h-5" aria-hidden="true" />
          <span>Buat Event</span>
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="p-4 rounded-[10px] bg-white border border-[#AAB7C4]">
          <div className="text-sm font-medium text-[#12623A] flex items-center gap-1.5">
            <Tag className="w-4 h-4" aria-hidden="true" />
            Berlaku hari ini
          </div>
          <div className="text-[32px] font-bold text-[#12623A] leading-tight mt-1 tnum">
            {activeToday.length}
          </div>
        </div>
        <div className="p-4 rounded-[10px] bg-white border border-[#AAB7C4]">
          <div className="text-sm font-medium text-[#526171] flex items-center gap-1.5">
            <CalendarDays className="w-4 h-4" aria-hidden="true" />
            Akan datang
          </div>
          <div className="text-[32px] font-bold text-[#16324F] leading-tight mt-1 tnum">
            {upcoming.length}
          </div>
        </div>
        <div className="p-4 rounded-[10px] bg-white border border-[#AAB7C4]">
          <div className="text-sm font-medium text-[#526171] flex items-center gap-1.5">
            <CircleSlash className="w-4 h-4" aria-hidden="true" />
            Nonaktif
          </div>
          <div className="text-[32px] font-bold text-[#16324F] leading-tight mt-1 tnum">
            {inactive.length}
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#AAB7C4] rounded-[10px] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead>
              <tr className="bg-[#F5F7FA] border-b border-[#AAB7C4]">
                <th className="py-3 px-4 text-sm font-semibold text-[#526171]">Nama event</th>
                <th className="py-3 px-4 text-sm font-semibold text-[#526171]">Diskon</th>
                <th className="py-3 px-4 text-sm font-semibold text-[#526171]">Periode</th>
                <th className="py-3 px-4 text-sm font-semibold text-[#526171]">Status</th>
                <th className="py-3 px-4 text-sm font-semibold text-[#526171] text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#AAB7C4]">
              {events.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 px-4 text-center text-base text-[#526171]">
                    Belum ada event promo. Buat event pertama untuk mulai.
                  </td>
                </tr>
              ) : (
                events.map((event) => {
                  const status = promoEventStatus(event, today);
                  return (
                    <tr key={event.id} className="hover:bg-[#F5F7FA] transition-colors">
                      <td className="py-3 px-4 align-middle">
                        <div className="text-base font-semibold text-[#17212B]">{event.name}</div>
                      </td>
                      <td className="py-3 px-4 align-middle whitespace-nowrap text-base font-semibold text-[#16324F] tnum">
                        {discountLabel(event)}
                      </td>
                      <td className="py-3 px-4 align-middle whitespace-nowrap text-base text-[#17212B] tnum">
                        {formatDateKey(event.startDate)} – {formatDateKey(event.endDate)}
                      </td>
                      <td className="py-3 px-4 align-middle whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-sm font-semibold border ${STATUS_STYLES[status]}`}
                        >
                          {status}
                        </span>
                      </td>
                      <td className="py-3 px-4 align-middle">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEdit(event)}
                            className="min-h-[48px] px-4 rounded-[10px] bg-white border border-[#AAB7C4] hover:border-[#245477] hover:bg-[#EDF4FF] text-[#16324F] text-sm font-semibold inline-flex items-center gap-1.5 transition-colors"
                          >
                            <Pencil className="w-4 h-4" aria-hidden="true" />
                            <span>Ubah</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleEvent(event.id)}
                            className="min-h-[48px] px-4 rounded-[10px] bg-white border border-[#AAB7C4] hover:border-[#245477] hover:bg-[#F5F7FA] text-[#16324F] text-sm font-semibold transition-colors"
                          >
                            {event.isActive ? 'Nonaktifkan' : 'Aktifkan'}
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
        Event hanya muncul di kasir pada rentang tanggalnya. Event yang sudah dipakai transaksi
        tidak bisa dihapus, cukup dinonaktifkan.
      </p>

      {formOpen && (
        <PromoEventFormModal
          editing={editing}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          onSubmit={handleSubmit}
        />
      )}
    </div>
  );
}
