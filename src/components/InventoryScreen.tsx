import { Edit3, PackagePlus, Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  PartCategory,
  PartIllustrationKind,
  SparePart,
  StockAdjustmentLog,
  StockStatus,
  UserRole,
} from '../types/retail';
import {
  calculateMarginPercent,
  formatDateTime,
  formatRupiah,
  getStockStatus,
} from '../utils/format';
import { PartIllustration } from './PartIllustration';
import { StockStatusBadge } from './StatusBadge';

interface InventoryScreenProps {
  parts: SparePart[];
  role: UserRole;
  logs: StockAdjustmentLog[];
  initialStatusFilter?: 'Semua' | StockStatus;
  onAdjustStock: (partId: string, delta: number, reason: string) => void;
  onSavePart: (partData: Omit<SparePart, 'id'>, existingId?: string) => void;
}

const CATEGORIES: PartCategory[] = [
  'Semua',
  'Drivetrain',
  'Pengereman',
  'Ban & Velg',
  'Kokpit & Sadel',
  'Aksesoris',
];

const ILLUSTRATIONS: Array<{ value: PartIllustrationKind; label: string }> = [
  { value: 'chain', label: 'Rantai' },
  { value: 'cassette', label: 'Cassette / Sprocket' },
  { value: 'derailleur', label: 'Derailleur' },
  { value: 'bottom-bracket', label: 'Bottom Bracket' },
  { value: 'brake-pad', label: 'Kampas Rem' },
  { value: 'disc-rotor', label: 'Rotor Cakram' },
  { value: 'hydraulic-lever', label: 'Rem Hidrolik' },
  { value: 'tire', label: 'Ban Luar' },
  { value: 'inner-tube', label: 'Ban Dalam' },
  { value: 'rim', label: 'Velg / Rim' },
  { value: 'saddle', label: 'Sadel' },
  { value: 'grip', label: 'Handgrip' },
  { value: 'pedal', label: 'Pedal' },
  { value: 'headlight', label: 'Lampu Sepeda' },
  { value: 'pump', label: 'Pompa' },
];

export function InventoryScreen({
  parts,
  role,
  logs,
  initialStatusFilter = 'Semua',
  onAdjustStock,
  onSavePart,
}: InventoryScreenProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Semua' | StockStatus>(initialStatusFilter);
  const [categoryFilter, setCategoryFilter] = useState<PartCategory>('Semua');

  // Stock adjustment modal state
  const [adjustingPart, setAdjustingPart] = useState<SparePart | null>(null);
  const [adjustMode, setAdjustMode] = useState<'tambah' | 'kurang'>('tambah');
  const [adjustQty, setAdjustQty] = useState<number>(5);
  const [adjustReason, setAdjustReason] = useState<string>('Restok dari pemasok');

  // Add/Edit SKU modal state (Manager only)
  const [partModalOpen, setPartModalOpen] = useState(false);
  const [editingPartId, setEditingPartId] = useState<string | undefined>(undefined);
  const [formSku, setFormSku] = useState('');
  const [formBarcode, setFormBarcode] = useState('');
  const [formName, setFormName] = useState('');
  const [formBrand, setFormBrand] = useState('');
  const [formCategory, setFormCategory] =
    useState<Exclude<PartCategory, 'Semua'>>('Drivetrain');
  const [formUnit, setFormUnit] = useState('Pcs');
  const [formRack, setFormRack] = useState('Rak A-01');
  const [formHargaJual, setFormHargaJual] = useState('150000');
  const [formHargaModal, setFormHargaModal] = useState('110000');
  const [formSupplier, setFormSupplier] = useState('PT Rodalink Distribusi Nusantara');
  const [formStock, setFormStock] = useState('10');
  const [formMinStock, setFormMinStock] = useState('4');
  const [formIllustration, setFormIllustration] = useState<PartIllustrationKind>('chain');
  const [formSpec, setFormSpec] = useState('');

  const stats = useMemo(() => {
    let aman = 0;
    let menipis = 0;
    let habis = 0;
    let totalModalValue = 0;

    for (const part of parts) {
      const st = getStockStatus(part.stock, part.minStock);
      if (st === 'Aman') aman += 1;
      else if (st === 'Menipis') menipis += 1;
      else habis += 1;
      totalModalValue += part.stock * part.hargaModal;
    }

    return { total: parts.length, aman, menipis, habis, totalModalValue };
  }, [parts]);

  const filteredParts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return parts.filter((part) => {
      const st = getStockStatus(part.stock, part.minStock);
      if (statusFilter !== 'Semua' && st !== statusFilter) return false;
      if (categoryFilter !== 'Semua' && part.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        part.name.toLowerCase().includes(q) ||
        part.sku.toLowerCase().includes(q) ||
        part.barcode.toLowerCase().includes(q) ||
        part.brand.toLowerCase().includes(q) ||
        part.rackLocation.toLowerCase().includes(q)
      );
    });
  }, [parts, searchQuery, statusFilter, categoryFilter]);

  const openAdjustModal = (part: SparePart) => {
    setAdjustingPart(part);
    setAdjustMode('tambah');
    setAdjustQty(5);
    setAdjustReason('Restok dari pemasok');
  };

  const handleConfirmAdjust = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustingPart || adjustQty <= 0) return;
    const delta = adjustMode === 'tambah' ? adjustQty : -adjustQty;
    onAdjustStock(adjustingPart.id, delta, adjustReason.trim() || 'Penyesuaian stok');
    setAdjustingPart(null);
  };

  const openCreatePartModal = () => {
    setEditingPartId(undefined);
    const nextIdx = String(parts.length + 1).padStart(3, '0');
    setFormSku(`VLC-PRT-${nextIdx}`);
    setFormBarcode(`899401100${Math.floor(1000 + Math.random() * 8999)}`);
    setFormName('');
    setFormBrand('Shimano');
    setFormCategory('Drivetrain');
    setFormUnit('Pcs');
    setFormRack('Rak A-06');
    setFormHargaJual('180000');
    setFormHargaModal('135000');
    setFormSupplier('PT Rodalink Distribusi Nusantara');
    setFormStock('10');
    setFormMinStock('4');
    setFormIllustration('chain');
    setFormSpec('');
    setPartModalOpen(true);
  };

  const openEditPartModal = (part: SparePart) => {
    setEditingPartId(part.id);
    setFormSku(part.sku);
    setFormBarcode(part.barcode);
    setFormName(part.name);
    setFormBrand(part.brand);
    setFormCategory(part.category);
    setFormUnit(part.unit);
    setFormRack(part.rackLocation);
    setFormHargaJual(String(part.hargaJual));
    setFormHargaModal(String(part.hargaModal));
    setFormSupplier(part.supplierName);
    setFormStock(String(part.stock));
    setFormMinStock(String(part.minStock));
    setFormIllustration(part.illustration);
    setFormSpec(part.specNote);
    setPartModalOpen(true);
  };

  const handleSavePartForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formSku.trim()) return;
    onSavePart(
      {
        sku: formSku.trim(),
        barcode: formBarcode.trim() || '-',
        name: formName.trim(),
        brand: formBrand.trim() || '-',
        category: formCategory,
        unit: formUnit.trim() || 'Pcs',
        rackLocation: formRack.trim() || 'Rak A-01',
        hargaJual: Math.max(0, Number(formHargaJual) || 0),
        hargaModal: Math.max(0, Number(formHargaModal) || 0),
        supplierName: formSupplier.trim() || '-',
        stock: Math.max(0, Number(formStock) || 0),
        minStock: Math.max(1, Number(formMinStock) || 1),
        illustration: formIllustration,
        specNote: formSpec.trim() || 'Onderdil standar toko',
      },
      editingPartId
    );
    setPartModalOpen(false);
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-[1440px] mx-auto w-full">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[24px] sm:text-[28px] font-bold text-[#16324F] leading-tight">
            Inventaris &amp; Kontrol Stok
          </h1>
          <p className="text-sm text-[#526171] mt-0.5">
            Pantau ketersediaan onderdil per rak, status batas aman, dan penyesuaian stok masuk/keluar.
          </p>
        </div>

        {/* Role-gated: Only Manajer sees Tambah Onderdil */}
        {role === 'manajer' && (
          <button
            type="button"
            onClick={openCreatePartModal}
            className="min-h-[48px] px-5 rounded-[10px] bg-[#F59A23] hover:bg-[#E28A18] active:bg-[#CF7B0F] text-[#17212B] text-base font-bold flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
          >
            <PackagePlus className="w-5 h-5" aria-hidden="true" />
            <span>Tambah Onderdil</span>
          </button>
        )}
      </div>

      {/* KPI Strip */}
      <div className={`grid grid-cols-2 ${role === 'manajer' ? 'lg:grid-cols-5' : 'lg:grid-cols-4'} gap-4`}>
        <button
          type="button"
          onClick={() => setStatusFilter('Semua')}
          className={`text-left p-4 rounded-[10px] bg-white border transition-colors ${
            statusFilter === 'Semua' ? 'border-[#245477] ring-1 ring-[#245477]' : 'border-[#AAB7C4]'
          }`}
        >
          <div className="text-sm font-medium text-[#526171]">Total SKU Aktif</div>
          <div className="text-[32px] font-bold text-[#16324F] leading-tight mt-1 tnum">
            {stats.total}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('Aman')}
          className={`text-left p-4 rounded-[10px] bg-white border transition-colors ${
            statusFilter === 'Aman' ? 'border-[#12623A] ring-1 ring-[#12623A]' : 'border-[#AAB7C4]'
          }`}
        >
          <div className="text-sm font-medium text-[#12623A]">Stok Aman</div>
          <div className="text-[32px] font-bold text-[#12623A] leading-tight mt-1 tnum">
            {stats.aman}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('Menipis')}
          className={`text-left p-4 rounded-[10px] bg-white border transition-colors ${
            statusFilter === 'Menipis'
              ? 'border-[#714400] ring-1 ring-[#714400]'
              : 'border-[#AAB7C4]'
          }`}
        >
          <div className="text-sm font-medium text-[#714400]">Stok Menipis</div>
          <div className="text-[32px] font-bold text-[#714400] leading-tight mt-1 tnum">
            {stats.menipis}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('Habis')}
          className={`text-left p-4 rounded-[10px] bg-white border transition-colors ${
            statusFilter === 'Habis'
              ? 'border-[#9E1B16] ring-1 ring-[#9E1B16]'
              : 'border-[#AAB7C4]'
          }`}
        >
          <div className="text-sm font-medium text-[#9E1B16]">Stok Habis</div>
          <div className="text-[32px] font-bold text-[#9E1B16] leading-tight mt-1 tnum">
            {stats.habis}
          </div>
        </button>

        {/* Role-Based Visual Isolation: Completely omitted from DOM when role === 'kasir' */}
        {role === 'manajer' && (
          <div className="col-span-2 lg:col-span-1 p-4 rounded-[10px] bg-white border border-[#AAB7C4]">
            <div className="text-sm font-medium text-[#526171]">Nilai Modal Stok</div>
            <div className="text-[24px] font-bold text-[#16324F] leading-tight mt-2 tnum">
              {formatRupiah(stats.totalModalValue)}
            </div>
          </div>
        )}
      </div>

      {/* Filter & Search Bar */}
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
            placeholder="Cari SKU, barcode, merek, rak, atau nama onderdil..."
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
            aria-label="Filter kategori onderdil"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as PartCategory)}
            className="min-h-[48px] px-3.5 rounded-[10px] bg-white border border-[#AAB7C4] text-base font-medium text-[#17212B]"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                Kategori: {cat}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter status stok"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'Semua' | StockStatus)}
            className="min-h-[48px] px-3.5 rounded-[10px] bg-white border border-[#AAB7C4] text-base font-medium text-[#17212B]"
          >
            <option value="Semua">Status: Semua</option>
            <option value="Aman">Status: Aman</option>
            <option value="Menipis">Status: Menipis</option>
            <option value="Habis">Status: Habis</option>
          </select>
        </div>
      </div>

      {/* Inventory Data Table */}
      <div className="bg-white border border-[#AAB7C4] rounded-[10px] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-[#16324F] text-white text-sm font-bold uppercase tracking-wide">
                <th className="py-3.5 px-4 whitespace-nowrap">SKU &amp; Barcode</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Onderdil</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Rak &amp; Kategori</th>
                <th className="py-3.5 px-4 whitespace-nowrap text-right">Harga Jual</th>
                {role === 'manajer' && (
                  <>
                    <th className="py-3.5 px-4 whitespace-nowrap text-right">Harga Modal</th>
                    <th className="py-3.5 px-4 whitespace-nowrap text-right">Margin</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Pemasok</th>
                  </>
                )}
                <th className="py-3.5 px-4 whitespace-nowrap text-right">Stok</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Status</th>
                <th className="py-3.5 px-4 whitespace-nowrap text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#AAB7C4]">
              {filteredParts.length === 0 ? (
                <tr>
                  <td
                    colSpan={role === 'manajer' ? 10 : 7}
                    className="py-12 px-4 text-center text-base text-[#526171]"
                  >
                    Tidak ada data onderdil yang sesuai filter.
                  </td>
                </tr>
              ) : (
                filteredParts.map((part) => {
                  const status = getStockStatus(part.stock, part.minStock);
                  const margin = calculateMarginPercent(part.hargaJual, part.hargaModal);
                  return (
                    <tr
                      key={part.id}
                      className="min-h-[56px] hover:bg-[#F5F7FA] transition-colors"
                    >
                      <td className="py-3 px-4 align-middle whitespace-nowrap">
                        <div className="text-base font-semibold text-[#16324F] tnum">
                          {part.sku}
                        </div>
                        <div className="text-sm text-[#526171] tnum">{part.barcode}</div>
                      </td>
                      <td className="py-3 px-4 align-middle min-w-[240px]">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-[6px] border border-[#E2E7EC] bg-white flex items-center justify-center shrink-0">
                            <PartIllustration kind={part.illustration} className="w-9 h-9" />
                          </div>
                          <div>
                            <div className="text-base font-semibold text-[#17212B] leading-snug">
                              {part.name}
                            </div>
                            <div className="text-sm text-[#526171]">
                              {part.brand} · {part.specNote}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 align-middle whitespace-nowrap">
                        <div className="text-base font-medium text-[#17212B] tnum">
                          {part.rackLocation}
                        </div>
                        <div className="text-sm text-[#526171]">{part.category}</div>
                      </td>
                      <td className="py-3 px-4 align-middle text-right whitespace-nowrap text-base font-bold text-[#16324F] tnum">
                        {formatRupiah(part.hargaJual)}
                      </td>

                      {/* Role-Based Visual Isolation: Modal, Margin, Supplier strictly excluded in Kasir DOM */}
                      {role === 'manajer' && (
                        <>
                          <td className="py-3 px-4 align-middle text-right whitespace-nowrap text-base font-medium text-[#17212B] tnum">
                            {formatRupiah(part.hargaModal)}
                          </td>
                          <td className="py-3 px-4 align-middle text-right whitespace-nowrap text-base font-semibold text-[#12623A] tnum">
                            {margin}%
                          </td>
                          <td className="py-3 px-4 align-middle whitespace-nowrap text-sm text-[#17212B] max-w-[200px] truncate">
                            {part.supplierName}
                          </td>
                        </>
                      )}

                      <td className="py-3 px-4 align-middle text-right whitespace-nowrap">
                        <div className="text-base font-bold text-[#17212B] tnum">
                          {part.stock} {part.unit}
                        </div>
                        <div className="text-sm text-[#526171] tnum">Min: {part.minStock}</div>
                      </td>
                      <td className="py-3 px-4 align-middle whitespace-nowrap">
                        <StockStatusBadge status={status} />
                      </td>
                      <td className="py-3 px-4 align-middle text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openAdjustModal(part)}
                            className="min-h-[48px] px-3.5 rounded-[10px] bg-white border border-[#AAB7C4] hover:border-[#245477] hover:bg-[#EDF4FF] text-[#16324F] text-sm font-semibold inline-flex items-center gap-1.5 transition-colors"
                          >
                            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                            <span>Stok</span>
                          </button>

                          {role === 'manajer' && (
                            <button
                              type="button"
                              onClick={() => openEditPartModal(part)}
                              className="min-w-[48px] min-h-[48px] px-3 rounded-[10px] bg-white border border-[#AAB7C4] hover:border-[#245477] hover:bg-[#EDF4FF] text-[#16324F] inline-flex items-center justify-center transition-colors"
                              aria-label={`Edit ${part.name}`}
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                          )}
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

      {/* Recent Stock Adjustment Log */}
      {logs.length > 0 && (
        <div className="bg-white border border-[#AAB7C4] rounded-[10px] overflow-hidden">
          <div className="px-4 py-3.5 border-b border-[#AAB7C4] bg-[#F5F7FA]">
            <h2 className="text-base font-bold text-[#16324F]">
              Riwayat Penyesuaian Stok Terbaru
            </h2>
          </div>
          <div className="divide-y divide-[#AAB7C4]">
            {logs.slice(0, 6).map((log) => (
              <div
                key={log.id}
                className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <div className="text-base font-semibold text-[#17212B]">
                    {log.partName}{' '}
                    <span className="text-sm font-normal text-[#526171] tnum">({log.sku})</span>
                  </div>
                  <div className="text-sm text-[#526171]">
                    {log.reason} · Oleh {log.actorRole === 'manajer' ? 'Manajer' : 'Kasir'}
                  </div>
                </div>
                <div className="flex items-center gap-4 text-sm tnum">
                  <span
                    className={`font-bold ${
                      log.delta >= 0 ? 'text-[#12623A]' : 'text-[#9E1B16]'
                    }`}
                  >
                    {log.delta >= 0 ? `+${log.delta}` : log.delta} unit (Stok akhir: {log.newStock})
                  </span>
                  <span className="text-[#526171]">{formatDateTime(log.timestamp)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Stock Adjustment Modal */}
      {adjustingPart && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#001D37]/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="adjust-stock-title"
        >
          <form
            onSubmit={handleConfirmAdjust}
            className="w-full max-w-[460px] bg-white border border-[#AAB7C4] rounded-[14px] floating-surface overflow-hidden"
          >
            <div className="flex items-center justify-between px-6 py-4 bg-[#16324F] text-white">
              <div>
                <h2 id="adjust-stock-title" className="text-[20px] font-bold">
                  Penyesuaian Stok
                </h2>
                <p className="text-sm text-[#AEC9ED] tnum">{adjustingPart.sku}</p>
              </div>
              <button
                type="button"
                onClick={() => setAdjustingPart(null)}
                className="min-w-[48px] min-h-[48px] -mr-2 flex items-center justify-center rounded-[10px] hover:bg-[#245477]"
                aria-label="Tutup modal stok"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="p-3.5 rounded-[10px] bg-[#F5F7FA] border border-[#AAB7C4]">
                <div className="text-base font-semibold text-[#17212B]">{adjustingPart.name}</div>
                <div className="text-sm text-[#526171] mt-0.5 tnum">
                  Stok saat ini: <strong className="text-[#16324F]">{adjustingPart.stock}</strong>{' '}
                  {adjustingPart.unit}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setAdjustMode('tambah');
                    setAdjustReason('Restok dari pemasok');
                  }}
                  className={`min-h-[48px] rounded-[10px] border text-base font-semibold ${
                    adjustMode === 'tambah'
                      ? 'bg-[#DDF3E6] border-[#12623A] text-[#12623A]'
                      : 'bg-white border-[#AAB7C4] text-[#17212B]'
                  }`}
                >
                  + Tambah Stok
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdjustMode('kurang');
                    setAdjustReason('Koreksi opname / rusak');
                  }}
                  className={`min-h-[48px] rounded-[10px] border text-base font-semibold ${
                    adjustMode === 'kurang'
                      ? 'bg-[#FDE8E7] border-[#9E1B16] text-[#9E1B16]'
                      : 'bg-white border-[#AAB7C4] text-[#17212B]'
                  }`}
                >
                  - Kurangi Stok
                </button>
              </div>

              <div className="space-y-2">
                <label htmlFor="adjust-qty" className="block text-sm font-semibold text-[#17212B]">
                  Jumlah ({adjustingPart.unit})
                </label>
                <div className="flex gap-2">
                  <input
                    id="adjust-qty"
                    type="number"
                    min={1}
                    max={adjustMode === 'kurang' ? Math.max(1, adjustingPart.stock) : 999}
                    value={adjustQty}
                    onChange={(e) => setAdjustQty(Math.max(1, Number(e.target.value) || 1))}
                    className="flex-1 min-h-[48px] px-3.5 rounded-[10px] border border-[#AAB7C4] text-base font-bold text-[#16324F] tnum"
                  />
                  {[1, 5, 10].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAdjustQty(preset)}
                      className="min-w-[48px] min-h-[48px] px-3 rounded-[10px] border border-[#AAB7C4] bg-white hover:bg-[#F5F7FA] text-base font-semibold text-[#16324F] tnum"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="adjust-reason" className="block text-sm font-semibold text-[#17212B]">
                  Alasan Penyesuaian
                </label>
                <input
                  id="adjust-reason"
                  type="text"
                  required
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  className="w-full min-h-[48px] px-3.5 rounded-[10px] border border-[#AAB7C4] text-base text-[#17212B]"
                />
              </div>
            </div>

            <div className="px-6 py-4 bg-[#F5F7FA] border-t border-[#AAB7C4] flex gap-3">
              <button
                type="button"
                onClick={() => setAdjustingPart(null)}
                className="flex-1 min-h-[48px] rounded-[10px] bg-white border border-[#AAB7C4] text-[#16324F] text-base font-semibold"
              >
                Batal
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[48px] rounded-[10px] bg-[#F59A23] hover:bg-[#E28A18] text-[#17212B] text-base font-bold"
              >
                Simpan Stok
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Manager Add/Edit Spare Part Modal */}
      {partModalOpen && role === 'manajer' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#001D37]/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="part-modal-title"
        >
          <form
            onSubmit={handleSavePartForm}
            className="w-full max-w-[640px] bg-white border border-[#AAB7C4] rounded-[14px] floating-surface overflow-hidden flex flex-col max-h-[90vh]"
          >
            <div className="flex items-center justify-between px-6 py-4 bg-[#16324F] text-white shrink-0">
              <h2 id="part-modal-title" className="text-[20px] font-bold">
                {editingPartId ? 'Edit Data Onderdil' : 'Tambah Onderdil Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setPartModalOpen(false)}
                className="min-w-[48px] min-h-[48px] -mr-2 flex items-center justify-center rounded-[10px] hover:bg-[#245477]"
                aria-label="Tutup form onderdil"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-sm font-semibold text-[#17212B] mb-1">
                  Nama Onderdil *
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Contoh: Shifter Shimano Deore M5100 11-Speed"
                  className="w-full min-h-[48px] px-3.5 rounded-[10px] border border-[#AAB7C4] text-base"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#17212B] mb-1">Kode SKU *</label>
                <input
                  type="text"
                  required
                  value={formSku}
                  onChange={(e) => setFormSku(e.target.value)}
                  className="w-full min-h-[48px] px-3.5 rounded-[10px] border border-[#AAB7C4] text-base tnum"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#17212B] mb-1">Barcode</label>
                <input
                  type="text"
                  value={formBarcode}
                  onChange={(e) => setFormBarcode(e.target.value)}
                  className="w-full min-h-[48px] px-3.5 rounded-[10px] border border-[#AAB7C4] text-base tnum"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#17212B] mb-1">Merek</label>
                <input
                  type="text"
                  value={formBrand}
                  onChange={(e) => setFormBrand(e.target.value)}
                  className="w-full min-h-[48px] px-3.5 rounded-[10px] border border-[#AAB7C4] text-base"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#17212B] mb-1">Kategori</label>
                <select
                  value={formCategory}
                  onChange={(e) =>
                    setFormCategory(e.target.value as Exclude<PartCategory, 'Semua'>)
                  }
                  className="w-full min-h-[48px] px-3.5 rounded-[10px] border border-[#AAB7C4] text-base bg-white"
                >
                  {CATEGORIES.filter((c) => c !== 'Semua').map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#17212B] mb-1">
                  Harga Jual (Rp) *
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={formHargaJual}
                  onChange={(e) => setFormHargaJual(e.target.value)}
                  className="w-full min-h-[48px] px-3.5 rounded-[10px] border border-[#AAB7C4] text-base font-bold tnum"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#17212B] mb-1">
                  Harga Modal (Rp) *
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={formHargaModal}
                  onChange={(e) => setFormHargaModal(e.target.value)}
                  className="w-full min-h-[48px] px-3.5 rounded-[10px] border border-[#AAB7C4] text-base tnum"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#17212B] mb-1">Stok Awal</label>
                <input
                  type="number"
                  min={0}
                  value={formStock}
                  onChange={(e) => setFormStock(e.target.value)}
                  className="w-full min-h-[48px] px-3.5 rounded-[10px] border border-[#AAB7C4] text-base tnum"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#17212B] mb-1">
                  Batas Minimum Stok
                </label>
                <input
                  type="number"
                  min={1}
                  value={formMinStock}
                  onChange={(e) => setFormMinStock(e.target.value)}
                  className="w-full min-h-[48px] px-3.5 rounded-[10px] border border-[#AAB7C4] text-base tnum"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#17212B] mb-1">Lokasi Rak</label>
                <input
                  type="text"
                  value={formRack}
                  onChange={(e) => setFormRack(e.target.value)}
                  className="w-full min-h-[48px] px-3.5 rounded-[10px] border border-[#AAB7C4] text-base tnum"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#17212B] mb-1">Satuan</label>
                <input
                  type="text"
                  value={formUnit}
                  onChange={(e) => setFormUnit(e.target.value)}
                  className="w-full min-h-[48px] px-3.5 rounded-[10px] border border-[#AAB7C4] text-base"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#17212B] mb-1">Pemasok</label>
                <input
                  type="text"
                  value={formSupplier}
                  onChange={(e) => setFormSupplier(e.target.value)}
                  className="w-full min-h-[48px] px-3.5 rounded-[10px] border border-[#AAB7C4] text-base"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#17212B] mb-1">
                  Ikon Onderdil
                </label>
                <select
                  value={formIllustration}
                  onChange={(e) => setFormIllustration(e.target.value as PartIllustrationKind)}
                  className="w-full min-h-[48px] px-3.5 rounded-[10px] border border-[#AAB7C4] text-base bg-white"
                >
                  {ILLUSTRATIONS.map((ill) => (
                    <option key={ill.value} value={ill.value}>
                      {ill.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-semibold text-[#17212B] mb-1">
                  Catatan Spesifikasi
                </label>
                <input
                  type="text"
                  value={formSpec}
                  onChange={(e) => setFormSpec(e.target.value)}
                  placeholder="Contoh: 11-Speed · Direct Mount"
                  className="w-full min-h-[48px] px-3.5 rounded-[10px] border border-[#AAB7C4] text-base"
                />
              </div>
            </div>

            <div className="px-6 py-4 bg-[#F5F7FA] border-t border-[#AAB7C4] flex gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setPartModalOpen(false)}
                className="flex-1 min-h-[48px] rounded-[10px] bg-white border border-[#AAB7C4] text-[#16324F] text-base font-semibold"
              >
                Batal
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[48px] rounded-[10px] bg-[#F59A23] hover:bg-[#E28A18] text-[#17212B] text-base font-bold flex items-center justify-center gap-2"
              >
                <Plus className="w-5 h-5" aria-hidden="true" />
                <span>{editingPartId ? 'Simpan Perubahan' : 'Simpan Onderdil'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
