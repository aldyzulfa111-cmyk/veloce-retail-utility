import {
  Camera,
  ChevronUp,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { useCallback, useMemo, useRef, useState } from 'react';
import type { CartItem, Customer, PartCategory, PromoEvent, SparePart } from '../types/retail';
import { formatRupiah, getStockStatus } from '../utils/format';
import { BarcodeScannerModal } from './BarcodeScannerModal';
import { PartIllustration } from './PartIllustration';
import { StockStatusBadge } from './StatusBadge';

interface PosScreenProps {
  parts: SparePart[];
  cart: CartItem[];
  customers: Customer[];
  selectedCustomerId: string;
  jasaPasang: number;
  diskonMode: 'nominal' | 'persen';
  diskonValue: number;
  manualDiscount: number;
  totalDiscount: number;
  promoDiscount: number;
  discountCapped: boolean;
  promoEvents: PromoEvent[];
  selectedPromoEventId: string | null;
  onSelectPromoEvent: (id: string | null) => void;
  onSelectCustomer: (customerId: string) => void;
  onAddCustomer: (name: string, phone: string, bikeNote: string) => Customer;
  onAddToCart: (part: SparePart) => void;
  onUpdateCartQty: (partId: string, delta: number) => void;
  onRemoveCartItem: (partId: string) => void;
  onClearCart: () => void;
  onSetJasaPasang: (amount: number) => void;
  onSetDiskonMode: (mode: 'nominal' | 'persen') => void;
  onSetDiskonValue: (value: number) => void;
  onOpenPayment: () => void;
}

const CATEGORIES: PartCategory[] = [
  'Semua',
  'Drivetrain',
  'Pengereman',
  'Ban & Velg',
  'Kokpit & Sadel',
  'Aksesoris',
];

export function PosScreen({
  parts,
  cart,
  customers,
  selectedCustomerId,
  jasaPasang,
  diskonMode,
  diskonValue,
  manualDiscount,
  totalDiscount,
  promoDiscount,
  discountCapped,
  promoEvents,
  selectedPromoEventId,
  onSelectPromoEvent,
  onSelectCustomer,
  onAddCustomer,
  onAddToCart,
  onUpdateCartQty,
  onRemoveCartItem,
  onClearCart,
  onSetJasaPasang,
  onSetDiskonMode,
  onSetDiskonValue,
  onOpenPayment,
}: PosScreenProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<PartCategory>('Semua');
  const [scanFeedback, setScanFeedback] = useState<string | null>(null);
  const [customerPopoverOpen, setCustomerPopoverOpen] = useState(false);
  const [customerSearch, setCustomerSearch] = useState('');
  const [addingCustomer, setAddingCustomer] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustBike, setNewCustBike] = useState('');
  const [mobileCartOpen, setMobileCartOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);

  const filteredParts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return parts.filter((part) => {
      const matchesCategory = selectedCategory === 'Semua' || part.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!q) return true;
      return (
        part.name.toLowerCase().includes(q) ||
        part.sku.toLowerCase().includes(q) ||
        part.barcode.toLowerCase().includes(q) ||
        part.brand.toLowerCase().includes(q)
      );
    });
  }, [parts, searchQuery, selectedCategory]);

  const cartQtyMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of cart) {
      map.set(item.partId, item.quantity);
    }
    return map;
  }, [cart]);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId) ?? customers[0],
    [customers, selectedCustomerId]
  );

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.bikeNote.toLowerCase().includes(q)
    );
  }, [customers, customerSearch]);

  const totalItemsCount = useMemo(
    () => cart.reduce((acc, item) => acc + item.quantity, 0),
    [cart]
  );
  const subtotal = useMemo(
    () => cart.reduce((acc, item) => acc + item.hargaJual * item.quantity, 0),
    [cart]
  );
  const grandTotal = Math.max(0, subtotal + jasaPasang - totalDiscount);
  const selectedPromoEvent =
    promoEvents.find((event) => event.id === selectedPromoEventId) ?? null;

  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim().toLowerCase();
    if (!q) return;

    const exactMatch = parts.find(
      (p) => p.barcode.toLowerCase() === q || p.sku.toLowerCase() === q
    );
    if (exactMatch) {
      if (exactMatch.stock <= 0) {
        setScanFeedback(`Stok habis: ${exactMatch.name}`);
      } else {
        onAddToCart(exactMatch);
        setScanFeedback(`Ditambahkan: ${exactMatch.name}`);
        setSearchQuery('');
      }
      setTimeout(() => setScanFeedback(null), 2600);
    }
  };

  const handleDetectedFromCamera = useCallback(
    (part: SparePart) => {
      onAddToCart(part);
      setScanFeedback(`Scan kamera (${part.sku}): ${part.name}`);
      setTimeout(() => setScanFeedback(null), 3000);
    },
    [onAddToCart]
  );

  const handleCreateCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustName.trim()) return;
    const created = onAddCustomer(
      newCustName.trim(),
      newCustPhone.trim() || '-',
      newCustBike.trim() || 'Sepeda Pelanggan'
    );
    onSelectCustomer(created.id);
    setNewCustName('');
    setNewCustPhone('');
    setNewCustBike('');
    setAddingCustomer(false);
    setCustomerPopoverOpen(false);
  };

  const cartRailContent = (
    <div className="flex flex-col h-full bg-white">
      {/* Rail Header + Customer Lookup */}
      <div className="p-4 border-b border-[#AAB7C4] space-y-3 shrink-0 relative">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[20px] font-bold text-[#16324F]">Ringkasan Transaksi</h2>
          <span className="inline-flex items-center justify-center min-w-[32px] h-7 px-2.5 rounded-full bg-[#E3EFFF] text-[#16324F] text-sm font-bold tnum">
            {totalItemsCount} Item
          </span>
        </div>

        {/* Customer Selector Button */}
        <button
          type="button"
          onClick={() => setCustomerPopoverOpen((prev) => !prev)}
          className="w-full min-h-[48px] px-3.5 py-2 rounded-[10px] bg-[#F5F7FA] border border-[#AAB7C4] hover:border-[#245477] flex items-center justify-between gap-2 text-left transition-colors"
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <User className="w-5 h-5 text-[#16324F] shrink-0" aria-hidden="true" />
            <span className="min-w-0">
              <span className="block text-base font-semibold text-[#17212B] truncate">
                {selectedCustomer?.name ?? 'Pelanggan Umum'}
              </span>
              <span className="block text-sm text-[#526171] truncate">
                {selectedCustomer?.bikeNote}
              </span>
            </span>
          </span>
          <span className="text-sm font-semibold text-[#245477] whitespace-nowrap shrink-0">
            Ganti
          </span>
        </button>

        {/* Customer Lookup Floating Popover */}
        {customerPopoverOpen && (
          <div className="absolute left-4 right-4 top-[calc(100%-4px)] z-30 bg-white border border-[#AAB7C4] rounded-[14px] floating-surface p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-base font-bold text-[#16324F]">Pilih Pelanggan</span>
              <button
                type="button"
                onClick={() => {
                  setCustomerPopoverOpen(false);
                  setAddingCustomer(false);
                }}
                className="min-w-[48px] min-h-[48px] -mr-2 flex items-center justify-center rounded-[10px] text-[#526171] hover:bg-[#F5F7FA]"
                aria-label="Tutup daftar pelanggan"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {!addingCustomer ? (
              <>
                <input
                  type="text"
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  placeholder="Cari nama, HP, atau tipe sepeda..."
                  className="w-full min-h-[48px] px-3 rounded-[10px] border border-[#AAB7C4] text-base text-[#17212B] placeholder-[#526171]"
                />
                <div className="max-h-52 overflow-y-auto divide-y divide-[#AAB7C4]">
                  {filteredCustomers.map((cust) => (
                    <button
                      key={cust.id}
                      type="button"
                      onClick={() => {
                        onSelectCustomer(cust.id);
                        setCustomerPopoverOpen(false);
                      }}
                      className={`w-full min-h-[48px] py-2 px-2 text-left flex items-center justify-between gap-2 hover:bg-[#F5F7FA] ${
                        cust.id === selectedCustomerId ? 'bg-[#EDF4FF]' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-base font-semibold text-[#17212B] truncate">
                          {cust.name}
                        </div>
                        <div className="text-sm text-[#526171] truncate tnum">
                          {cust.phone} · {cust.bikeNote}
                        </div>
                      </div>
                      {cust.isMember && (
                        <span className="px-2 py-0.5 rounded-[6px] bg-[#DDF3E6] text-[#12623A] text-sm font-semibold shrink-0">
                          Member
                        </span>
                      )}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setAddingCustomer(true)}
                  className="w-full min-h-[48px] px-4 rounded-[10px] bg-white border border-[#AAB7C4] hover:border-[#245477] text-[#16324F] text-base font-semibold flex items-center justify-center gap-2"
                >
                  <Plus className="w-5 h-5" aria-hidden="true" />
                  <span>Tambah Pelanggan Baru</span>
                </button>
              </>
            ) : (
              <form onSubmit={handleCreateCustomer} className="space-y-3">
                <input
                  type="text"
                  required
                  value={newCustName}
                  onChange={(e) => setNewCustName(e.target.value)}
                  placeholder="Nama pelanggan *"
                  className="w-full min-h-[48px] px-3 rounded-[10px] border border-[#AAB7C4] text-base text-[#17212B]"
                />
                <input
                  type="text"
                  value={newCustPhone}
                  onChange={(e) => setNewCustPhone(e.target.value)}
                  placeholder="No. HP (contoh: 0812-...)"
                  className="w-full min-h-[48px] px-3 rounded-[10px] border border-[#AAB7C4] text-base text-[#17212B] tnum"
                />
                <input
                  type="text"
                  value={newCustBike}
                  onChange={(e) => setNewCustBike(e.target.value)}
                  placeholder="Catatan sepeda (contoh: Polygon Strattos)"
                  className="w-full min-h-[48px] px-3 rounded-[10px] border border-[#AAB7C4] text-base text-[#17212B]"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setAddingCustomer(false)}
                    className="flex-1 min-h-[48px] rounded-[10px] border border-[#AAB7C4] text-[#16324F] text-base font-semibold"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="flex-1 min-h-[48px] rounded-[10px] bg-[#F59A23] text-[#17212B] text-base font-bold"
                  >
                    Simpan
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>

      {/* Cart Items List */}
      <div className="flex-1 overflow-y-auto divide-y divide-[#AAB7C4]">
        {cart.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <div className="w-14 h-14 mx-auto rounded-[10px] bg-[#F5F7FA] border border-[#AAB7C4] flex items-center justify-center text-[#526171]">
              <ShoppingBag className="w-7 h-7" aria-hidden="true" />
            </div>
            <div className="text-base font-semibold text-[#16324F]">Keranjang Masih Kosong</div>
            <p className="text-sm text-[#526171]">
              Ketuk kartu onderdil di sebelah kiri atau scan barcode untuk memulai transaksi.
            </p>
          </div>
        ) : (
          cart.map((item) => (
            <div key={item.partId} className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-base font-semibold text-[#17212B] leading-snug">
                    {item.name}
                  </div>
                  <div className="text-sm text-[#526171] tnum">
                    {item.sku} · {formatRupiah(item.hargaJual)} / {item.unit}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveCartItem(item.partId)}
                  className="min-w-[48px] min-h-[48px] -mt-1 -mr-1 flex items-center justify-center rounded-[10px] text-[#9E1B16] hover:bg-[#FDE8E7] transition-colors shrink-0"
                  aria-label={`Hapus ${item.name}`}
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>

              {/* 48px Steppers & Subtotal */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onUpdateCartQty(item.partId, -1)}
                    className="w-12 h-12 rounded-full border border-[#AAB7C4] bg-white hover:bg-[#F5F7FA] hover:border-[#245477] text-[#16324F] flex items-center justify-center transition-colors"
                    aria-label={`Kurangi jumlah ${item.name}`}
                  >
                    <Minus className="w-5 h-5" />
                  </button>
                  <div className="w-12 text-center text-base font-bold text-[#17212B] tnum">
                    {item.quantity}
                  </div>
                  <button
                    type="button"
                    disabled={item.quantity >= item.maxStock}
                    onClick={() => onUpdateCartQty(item.partId, 1)}
                    className="w-12 h-12 rounded-full border border-[#AAB7C4] bg-white hover:bg-[#F5F7FA] hover:border-[#245477] disabled:bg-[#E2E7EC] disabled:text-[#526171] text-[#16324F] flex items-center justify-center transition-colors"
                    aria-label={`Tambah jumlah ${item.name}`}
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>

                <div className="text-base font-bold text-[#16324F] tnum whitespace-nowrap">
                  {formatRupiah(item.hargaJual * item.quantity)}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Jasa Pasang, Diskon & Totals Footer */}
      <div className="p-4 border-t border-[#AAB7C4] bg-[#F5F7FA] space-y-3 shrink-0">
        {/* Jasa Pasang Quick Toggle */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onSetJasaPasang(jasaPasang > 0 ? 0 : 25000)}
            className={`min-h-[48px] px-3 rounded-[10px] border text-sm font-semibold flex items-center gap-2 transition-colors ${
              jasaPasang > 0
                ? 'bg-[#16324F] border-[#16324F] text-white'
                : 'bg-white border-[#AAB7C4] text-[#16324F] hover:border-[#245477]'
            }`}
          >
            <Wrench className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Jasa Pasang</span>
          </button>

          <div className="flex items-center gap-2">
            {[0, 15000, 25000, 50000].map((fee) => (
              <button
                key={fee}
                type="button"
                onClick={() => onSetJasaPasang(fee)}
                className={`min-h-[48px] px-2.5 rounded-[10px] border text-sm font-semibold tnum transition-colors ${
                  jasaPasang === fee
                    ? 'bg-[#E3EFFF] border-[#245477] text-[#16324F]'
                    : 'bg-white border-[#AAB7C4] text-[#526171] hover:text-[#16324F]'
                }`}
              >
                {fee === 0 ? '0' : `${fee / 1000}rb`}
              </button>
            ))}
          </div>
        </div>

        {/* Event Promo */}
        <div className="space-y-2">
          <label htmlFor="pos-promo" className="text-sm font-semibold text-[#526171]">
            Event promo
          </label>
          {promoEvents.length === 0 ? (
            <p className="text-sm text-[#526171]">
              Tidak ada event promo yang berlaku hari ini
            </p>
          ) : (
            <select
              id="pos-promo"
              value={selectedPromoEvent?.id ?? ''}
              onChange={(e) => onSelectPromoEvent(e.target.value || null)}
              className="w-full min-h-[48px] px-3 rounded-[10px] bg-white border border-[#AAB7C4] text-base text-[#17212B]"
            >
              <option value="">Tanpa event promo</option>
              {promoEvents.map((event) => (
                <option key={event.id} value={event.id}>
                  {event.name} ·{' '}
                  {event.discountType === 'persen'
                    ? `${event.discountValue}%`
                    : formatRupiah(event.discountValue)}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Diskon Row: mode Rp / %, input, preset persen */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="pos-diskon" className="text-sm font-semibold text-[#526171]">
              Diskon
            </label>
            <div
              role="group"
              aria-label="Mode diskon"
              className="inline-flex rounded-[10px] border border-[#AAB7C4] overflow-hidden bg-white"
            >
              <button
                type="button"
                aria-pressed={diskonMode === 'nominal'}
                onClick={() => onSetDiskonMode('nominal')}
                className={`min-h-[48px] w-12 text-sm font-semibold transition-colors ${
                  diskonMode === 'nominal'
                    ? 'bg-[#16324F] text-white'
                    : 'text-[#526171] hover:text-[#16324F]'
                }`}
              >
                Rp
              </button>
              <button
                type="button"
                aria-pressed={diskonMode === 'persen'}
                onClick={() => onSetDiskonMode('persen')}
                className={`min-h-[48px] w-12 text-sm font-semibold border-l border-[#AAB7C4] transition-colors ${
                  diskonMode === 'persen'
                    ? 'bg-[#16324F] text-white'
                    : 'text-[#526171] hover:text-[#16324F]'
                }`}
              >
                %
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <input
                id="pos-diskon"
                type="text"
                inputMode="numeric"
                aria-label={diskonMode === 'persen' ? 'Diskon dalam persen' : 'Diskon dalam rupiah'}
                value={diskonValue === 0 ? '' : String(diskonValue)}
                onChange={(e) => {
                  const raw = Number(e.target.value.replace(/[^0-9]/g, '')) || 0;
                  onSetDiskonValue(
                    diskonMode === 'persen'
                      ? Math.min(100, raw)
                      : Math.min(raw, subtotal + jasaPasang)
                  );
                }}
                placeholder="0"
                className="w-full min-h-[48px] pl-3 pr-9 rounded-[10px] bg-white border border-[#AAB7C4] text-right text-base font-semibold text-[#17212B] tnum"
              />
              <span
                aria-hidden="true"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#526171]"
              >
                {diskonMode === 'persen' ? '%' : 'Rp'}
              </span>
            </div>

            {diskonMode === 'persen' &&
              [5, 10, 20].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  aria-pressed={diskonValue === preset}
                  onClick={() => onSetDiskonValue(preset)}
                  className={`min-h-[48px] px-3 rounded-[10px] border text-sm font-semibold tnum transition-colors ${
                    diskonValue === preset
                      ? 'bg-[#E3EFFF] border-[#245477] text-[#16324F]'
                      : 'bg-white border-[#AAB7C4] text-[#526171] hover:text-[#16324F] hover:border-[#245477]'
                  }`}
                >
                  {preset}%
                </button>
              ))}
          </div>
        </div>

        {/* Summary Lines */}
        <div className="pt-2 border-t border-[#AAB7C4] space-y-1.5 text-base">
          <div className="flex justify-between gap-4">
            <span className="text-[#526171]">Subtotal</span>
            <span className="font-semibold text-[#17212B] tnum">{formatRupiah(subtotal)}</span>
          </div>
          {jasaPasang > 0 && (
            <div className="flex justify-between gap-4">
              <span className="text-[#526171]">Jasa Pasang Mekanik</span>
              <span className="font-semibold text-[#17212B] tnum">{formatRupiah(jasaPasang)}</span>
            </div>
          )}
          {promoDiscount > 0 && (
            <div className="flex justify-between gap-4">
              <span className="text-[#12623A]">
                Promo {selectedPromoEvent?.name ?? ''}
              </span>
              <span className="font-semibold text-[#12623A] tnum">
                -{formatRupiah(promoDiscount)}
              </span>
            </div>
          )}
          {manualDiscount > 0 && (
            <div className="flex justify-between gap-4">
              <span className="text-[#12623A]">Diskon</span>
              <span className="font-semibold text-[#12623A] tnum">
                -{formatRupiah(manualDiscount)}
              </span>
            </div>
          )}
          {discountCapped && (
            <p className="text-sm text-[#526171]">Diskon dibatasi sampai subtotal + jasa</p>
          )}
          <div className="flex justify-between items-center gap-4 pt-1">
            <span className="text-base font-bold text-[#16324F]">Total Tagihan</span>
            <span className="text-[24px] font-bold text-[#16324F] tnum">
              {formatRupiah(grandTotal)}
            </span>
          </div>
          <p className="text-sm text-[#526171]">PPN dihitung saat pembayaran</p>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2.5 pt-1">
          {cart.length > 0 && (
            <button
              type="button"
              onClick={onClearCart}
              className="min-h-[48px] px-4 rounded-[10px] bg-[#FDE8E7] border border-[#9E1B16] text-[#9E1B16] text-base font-semibold hover:bg-[#fbd5d3] transition-colors whitespace-nowrap"
            >
              Batalkan
            </button>
          )}
          <button
            type="button"
            disabled={cart.length === 0}
            onClick={() => {
              setMobileCartOpen(false);
              onOpenPayment();
            }}
            className="flex-1 min-h-[48px] px-5 rounded-[10px] bg-[#F59A23] hover:bg-[#E28A18] active:bg-[#CF7B0F] disabled:bg-[#E2E7EC] disabled:text-[#526171] text-[#17212B] text-base font-bold transition-colors whitespace-nowrap"
          >
            Lanjut ke Pembayaran
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex flex-1 min-h-0">
      {/* Left Pane: Search, Categories & Product Grid */}
      <div className="flex-1 min-w-0 p-4 sm:p-6 pb-28 md:pb-6 overflow-y-auto space-y-5">
        {/* Top Page Title & Barcode Feedback */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-[24px] sm:text-[28px] font-bold text-[#16324F] leading-tight">
              Kasir Penjualan Onderdil
            </h1>
            <p className="text-sm text-[#526171] mt-0.5">
              Cari nama barang, kode SKU, atau scan barcode untuk menambahkan ke keranjang.
            </p>
          </div>
          {scanFeedback && (
            <div className="px-3.5 py-2 rounded-[10px] bg-[#DDF3E6] border border-[#12623A] text-[#12623A] text-sm font-semibold">
              {scanFeedback}
            </div>
          )}
        </div>

        {/* Search & Barcode Scanner Input Bar */}
        <form onSubmit={handleBarcodeSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-5 h-5 text-[#526171] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari onderdil, SKU (VLC-...), atau ketik barcode lalu Enter..."
              className="w-full min-h-[48px] pl-11 pr-12 rounded-[10px] bg-white border border-[#AAB7C4] text-base text-[#17212B] placeholder-[#526171]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  searchInputRef.current?.focus();
                }}
                className="min-w-[48px] min-h-[48px] absolute right-0 top-0 flex items-center justify-center text-[#526171] hover:text-[#16324F]"
                aria-label="Hapus pencarian"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="min-h-[48px] px-4 rounded-[10px] bg-[#16324F] hover:bg-[#245477] text-white text-base font-semibold flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
          >
            <Camera className="w-5 h-5 text-[#F59A23]" aria-hidden="true" />
            <span>Scan Kamera</span>
          </button>
        </form>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`min-h-[48px] px-4 rounded-[10px] border text-base font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#16324F] border-[#16324F] text-white'
                    : 'bg-white border-[#AAB7C4] text-[#16324F] hover:border-[#245477] hover:bg-[#EDF4FF]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Product Catalog Grid (2 to 4 columns) */}
        {filteredParts.length === 0 ? (
          <div className="p-10 bg-white border border-[#AAB7C4] rounded-[10px] text-center space-y-3">
            <div className="text-base font-bold text-[#16324F]">
              Onderdil Tidak Ditemukan
            </div>
            <p className="text-sm text-[#526171]">
              Tidak ada item yang cocok dengan pencarian &ldquo;{searchQuery}&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('Semua');
              }}
              className="min-h-[48px] px-5 rounded-[10px] bg-white border border-[#AAB7C4] text-[#16324F] text-base font-semibold hover:border-[#245477]"
            >
              Reset Filter Katalog
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
            {filteredParts.map((part) => {
              const status = getStockStatus(part.stock, part.minStock);
              const inCartQty = cartQtyMap.get(part.id) ?? 0;
              const isOut = part.stock <= 0;

              return (
                <button
                  key={part.id}
                  type="button"
                  disabled={isOut}
                  onClick={() => onAddToCart(part)}
                  className={`group text-left bg-white border rounded-[10px] p-4 flex flex-col justify-between gap-3 transition-all ${
                    isOut
                      ? 'border-[#AAB7C4] opacity-75 cursor-not-allowed'
                      : inCartQty > 0
                      ? 'border-[#245477] ring-1 ring-[#245477] active:scale-[0.98]'
                      : 'border-[#AAB7C4] hover:border-[#245477] active:scale-[0.98]'
                  }`}
                >
                  <div className="space-y-3 w-full">
                    {/* Top Product Thumbnail on Pure #FFFFFF */}
                    <div className="relative h-28 w-full bg-white rounded-[6px] border border-[#E2E7EC] flex items-center justify-center overflow-hidden">
                      <PartIllustration kind={part.illustration} className="w-20 h-20" />
                      {inCartQty > 0 && (
                        <span className="absolute top-2 right-2 h-7 px-2.5 rounded-full bg-[#F59A23] text-[#17212B] text-sm font-bold flex items-center tnum">
                          {inCartQty}x
                        </span>
                      )}
                      <span className="absolute bottom-2 left-2 text-sm font-medium text-[#526171] tnum">
                        {part.rackLocation}
                      </span>
                    </div>

                    {/* SKU + Name */}
                    <div className="space-y-1">
                      <div className="text-sm font-medium text-[#526171] tnum truncate">
                        {part.sku} · {part.brand}
                      </div>
                      <div className="text-base font-semibold text-[#17212B] leading-snug line-clamp-2 min-h-[44px]">
                        {part.name}
                      </div>
                    </div>
                  </div>

                  {/* Price + Stock Badge */}
                  <div className="pt-2 border-t border-[#E2E7EC] w-full flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-base font-bold text-[#16324F] tnum whitespace-nowrap">
                      {formatRupiah(part.hargaJual)}
                    </span>
                    <StockStatusBadge status={status} stockCount={part.stock} />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Tablet / Desktop Persistent Transaction Summary Rail (360px - 400px) */}
      <aside
        className="hidden md:flex w-[360px] xl:w-[400px] shrink-0 border-l border-[#AAB7C4] bg-white flex-col h-[calc(100vh-4rem)] lg:h-screen sticky top-16 lg:top-0"
        aria-label="Panel ringkasan transaksi"
      >
        {cartRailContent}
      </aside>

      {/* Mobile Persistent Bottom Cart Bar (<=15% viewport height) */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#16324F] text-white border-t border-[#245477] px-4 py-2.5 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setMobileCartOpen(true)}
          className="flex-1 min-h-[48px] flex items-center justify-between gap-3 text-left pr-2"
        >
          <div>
            <div className="text-sm text-[#AEC9ED] tnum">
              {totalItemsCount} Item di Keranjang
            </div>
            <div className="text-[20px] font-bold text-white tnum">
              {formatRupiah(grandTotal)}
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-sm font-semibold text-[#F59A23]">
            <span>Lihat</span>
            <ChevronUp className="w-5 h-5" />
          </span>
        </button>

        <button
          type="button"
          disabled={cart.length === 0}
          onClick={onOpenPayment}
          className="min-h-[48px] px-4 rounded-[10px] bg-[#F59A23] disabled:bg-[#E2E7EC] disabled:text-[#526171] text-[#17212B] text-base font-bold whitespace-nowrap shrink-0"
        >
          Bayar
        </button>
      </div>

      {/* Mobile Full-Screen Cart Sheet */}
      {mobileCartOpen && (
        <div className="md:hidden fixed inset-0 z-50 bg-white flex flex-col">
          <div className="flex items-center justify-between px-4 h-16 bg-[#16324F] text-white shrink-0">
            <span className="text-[20px] font-bold">Keranjang Belanja</span>
            <button
              type="button"
              onClick={() => setMobileCartOpen(false)}
              className="min-w-[48px] min-h-[48px] -mr-2 flex items-center justify-center rounded-[10px]"
              aria-label="Tutup keranjang"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
          <div className="flex-1 min-h-0">{cartRailContent}</div>
        </div>
      )}

      {/* Camera Barcode Scanner Modal */}
      {scannerOpen && (
        <BarcodeScannerModal
          parts={parts}
          onDetectPart={handleDetectedFromCamera}
          onClose={() => setScannerOpen(false)}
        />
      )}
    </div>
  );
}
