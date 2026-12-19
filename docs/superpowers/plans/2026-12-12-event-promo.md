# Event Promo — Rencana Implementasi

> **Untuk pelaksana:** kerjakan berurutan. Tiap task berakhir dengan `npm run lint` bersih.

**Goal:** Manajer mengelola event promo bertanggal, kasir memilih event yang berlaku, dan potongannya bisa digabung dengan diskon manual.

**Architecture:** Data event di localStorage. `App.tsx` menghitung diskon event dan manual dari dasar yang sama, menjumlahkannya, lalu membatasi di dasar. Halaman manajer terpisah, kasir hanya memilih.

**Tech Stack:** React 19, TypeScript, Vite, Tailwind v4, lucide-react. Tanpa dependensi baru.

**Spec:** `docs/superpowers/specs/2026-12-12-event-promo-design.md`

## Global Constraints

- Dasar diskon: `subtotal + jasaPasang`. Event dan manual dihitung dari dasar itu, lalu `totalDiskon = min(dasar, diskonEvent + diskonManual)`.
- Event berlaku bila `isActive` dan `startDate <= hari ini <= endDate`, perbandingan string `YYYY-MM-DD`.
- Nilai persen dibatasi 0 sampai 100. Nominal dibatasi maksimal dasar.
- Token warna: navy `#16324F`, `#245477`, `#E3EFFF`, `#AEC9ED`, oranye `#F59A23`, hijau `#12623A` di atas `#DDF3E6`, merah `#9E1B16` di atas `#FDE8E7`, abu `#526171`, border `#AAB7C4`, latar `#F5F7FA`.
- Kontrol minimum 48px, angka `tnum`, radius kontrol 10px, modal 14px.
- Tidak ada hapus permanen event. Tidak ada dependensi baru.
- Jangan commit.

## Review Focus

1. Event dan manual sama-sama persen: potongan dijumlah dari dasar, bukan berlapis.
2. Jumlah potongan melebihi dasar: total berhenti di dasar, `promoEventDiscount` yang disimpan tidak melebihi `diskon`, dan struk tidak menampilkan potongan negatif.
3. Event dimatikan atau kedaluwarsa saat masih terpilih: bagian event jadi 0, diskon manual tetap.
4. Event dengan tanggal mulai lebih besar dari tanggal selesai ditolak formulir.
5. Transaksi lama tanpa field promo: struk tetap menampilkan baris Diskon seperti sebelumnya.

---

### Task 1: Tipe dan data contoh

**Files:**
- Modify: `src/types/retail.ts`
- Modify: `src/data/initialData.ts`

**Interfaces:**
- Produces: `PromoDiscountType`, `PromoEvent`, `PromoEventInput`
- Produces: `NavSection` bertambah `'promo'`
- Produces: `Transaction.promoEventName?: string`, `Transaction.promoEventDiscount?: number`
- Produces: `INITIAL_PROMO_EVENTS: PromoEvent[]`

- [ ] **Step 1: Tipe**

```ts
export type PromoDiscountType = 'persen' | 'nominal';

export interface PromoEvent {
  id: string;
  name: string;
  discountType: PromoDiscountType;
  discountValue: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

export interface PromoEventInput {
  name: string;
  discountType: PromoDiscountType;
  discountValue: number;
  startDate: string;
  endDate: string;
}
```

`NavSection` menjadi `'pos' | 'inventaris' | 'riwayat' | 'ringkasan' | 'kasir' | 'promo'`. Tambahkan dua field opsional promo ke `Transaction` setelah `diskon`.

- [ ] **Step 2: Data contoh**

Di `initialData.ts`, buat helper tanggal relatif:

```ts
function dateKey(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}
```

Lalu `INITIAL_PROMO_EVENTS`:

| id | Nama | Tipe | Nilai | Mulai | Selesai | Aktif |
|---|---|---|---|---|---|---|
| `promo-01` | Promo Gowes Sehat | persen | 15 | -3 hari | +7 hari | ya |
| `promo-02` | Promo Akhir Pekan | nominal | 25000 | +8 hari | +10 hari | ya |
| `promo-03` | Promo Ramadan | persen | 10 | -40 hari | -20 hari | ya |

- [ ] **Step 3: Verifikasi**

Run: `npm run lint`
Expected: bersih.

---

### Task 2: State dan perhitungan di App

**Files:**
- Modify: `src/App.tsx` (STORAGE_KEYS, state, perhitungan, handler, rute, NAV_TITLES, redirect peran)

**Interfaces:**
- Consumes: `INITIAL_PROMO_EVENTS`, `PromoEvent`, `PromoEventInput`
- Produces: props baru `PosScreen`: `promoEvents`, `selectedPromoEventId`, `promoDiscount`, `manualDiscount`, `totalDiscount`, `onSelectPromoEvent`
- Produces: props `PromoEventScreen`: `events`, `onAddEvent`, `onUpdateEvent`, `onToggleEvent`

- [ ] **Step 1: Storage dan state**

Tambahkan `promoEvents: 'veloce_promo_events_v1'` ke `STORAGE_KEYS`. State:

```ts
const [promoEvents, setPromoEvents] = useState<PromoEvent[]>(() =>
  readStorage<PromoEvent[]>(STORAGE_KEYS.promoEvents, INITIAL_PROMO_EVENTS)
);
const [selectedPromoEventId, setSelectedPromoEventId] = useState<string | null>(null);
```

Tambah effect penyimpanan seperti data lain.

- [ ] **Step 2: Event yang berlaku**

Helper modul:

```ts
function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
```

Di komponen:

```ts
const today = todayKey();
const todayPromoEvents = useMemo(
  () =>
    promoEvents
      .filter((e) => e.isActive && e.startDate <= today && e.endDate >= today)
      .sort((a, b) => a.name.localeCompare(b.name, 'id')),
  [promoEvents, today]
);
const selectedPromoEvent =
  todayPromoEvents.find((e) => e.id === selectedPromoEventId) ?? null;
```

- [ ] **Step 3: Hitung gabungan**

Ganti `effectiveDiscount` menjadi `manualDiscount` dengan rumus yang sudah ada. Tambahkan:

```ts
const promoDiscount = selectedPromoEvent
  ? selectedPromoEvent.discountType === 'persen'
    ? Math.round((discountBase * Math.min(100, Math.max(0, selectedPromoEvent.discountValue))) / 100)
    : Math.min(Math.max(0, selectedPromoEvent.discountValue), discountBase)
  : 0;
const totalDiscount = Math.min(discountBase, promoDiscount + manualDiscount);
const totalBeforeTax = Math.max(0, discountBase - totalDiscount);
```

`taxAmount` dan `cartGrandTotal` memakai `totalBeforeTax` seperti sekarang.

- [ ] **Step 4: Simpan ke transaksi**

```ts
diskon: totalDiscount,
promoEventName: selectedPromoEvent?.name,
promoEventDiscount: Math.min(promoDiscount, totalDiscount),
```

`handleClearCart` menambahkan `setSelectedPromoEventId(null)`.

- [ ] **Step 5: Handler event**

```ts
const handleAddPromoEvent = (input: PromoEventInput) => {
  setPromoEvents((prev) => [
    { id: `promo-${Date.now()}`, ...input, isActive: true },
    ...prev,
  ]);
};

const handleUpdatePromoEvent = (id: string, input: PromoEventInput) => {
  setPromoEvents((prev) => prev.map((e) => (e.id === id ? { ...e, ...input } : e)));
};

const handleTogglePromoEvent = (id: string) => {
  setPromoEvents((prev) =>
    prev.map((e) => (e.id === id ? { ...e, isActive: !e.isActive } : e))
  );
};
```

- [ ] **Step 6: Rute dan judul**

`NAV_TITLES.promo = 'Event Promo'`. Render:

```tsx
{activeNav === 'promo' && role === 'manajer' && (
  <PromoEventScreen
    events={promoEvents}
    onAddEvent={handleAddPromoEvent}
    onUpdateEvent={handleUpdatePromoEvent}
    onToggleEvent={handleTogglePromoEvent}
  />
)}
```

Redirect peran kasir: `if (nextRole === 'kasir' && (activeNav === 'kasir' || activeNav === 'promo')) setActiveNav('pos');`

- [ ] **Step 7: Verifikasi**

Run: `npm run lint`
Expected: error tersisa hanya karena `PosScreen` dan `PromoEventScreen` belum ada.

---

### Task 3: Menu sidebar

**Files:**
- Modify: `src/components/Sidebar.tsx`

- [ ] **Step 1: Item navigasi**

Impor `Tag` dari lucide-react. Tambahkan setelah `kasir`:

```ts
{ id: 'promo', label: 'Event Promo', icon: Tag },
```

Ubah filter menjadi:

```ts
NAV_ITEMS.filter(
  (item) => (item.id !== 'kasir' && item.id !== 'promo') || role === 'manajer'
)
```

- [ ] **Step 2: Verifikasi**

Run: `npm run lint`
Expected: bersih untuk Sidebar.

---

### Task 4: Halaman Event Promo

**Files:**
- Create: `src/components/PromoEventScreen.tsx`

**Interfaces:**
- Produces: `PromoEventScreen({ events, onAddEvent, onUpdateEvent, onToggleEvent })`
- Produces: `promoEventStatus(event, today)`, `validatePromoEventInput(input)`

- [ ] **Step 1: Status dan validasi**

```ts
export type PromoEventStatus = 'Berlaku hari ini' | 'Akan datang' | 'Berakhir' | 'Nonaktif';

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
  if (input.name.trim().length < 3) errors.name = 'Nama event minimal 3 karakter.';
  if (!Number.isFinite(input.discountValue) || input.discountValue <= 0) {
    errors.discountValue = 'Nilai diskon harus lebih dari 0.';
  } else if (input.discountType === 'persen' && input.discountValue > 100) {
    errors.discountValue = 'Persen maksimal 100.';
  }
  if (!input.startDate) errors.endDate = 'Tanggal mulai wajib diisi.';
  else if (!input.endDate) errors.endDate = 'Tanggal selesai wajib diisi.';
  else if (input.endDate < input.startDate) {
    errors.endDate = 'Tanggal selesai tidak boleh sebelum tanggal mulai.';
  }
  return errors;
}
```

- [ ] **Step 2: Halaman**

Header `Event Promo` dan keterangan singkat. Baris ringkasan: `{berlakuHariIni} berlaku hari ini · {nonaktif} nonaktif`. Tombol `Buat Event` oranye di kanan.

Tabel dengan `overflow-x-auto` dan `min-w-[720px]`, kolom: Nama, Diskon, Periode, Status, Aksi. Nilai diskon ditulis `15%` atau `Rp 25.000` memakai `formatRupiah`. Periode `12 Des 2026 – 19 Des 2026` dengan helper yang memecah `YYYY-MM-DD` menjadi `new Date(y, m - 1, d)` lalu `toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })`.

Status memakai badge: berlaku hijau `#DDF3E6`/`#12623A`, akan datang `#E3EFFF`/`#16324F`, berakhir dan nonaktif abu `#F5F7FA`/`#526171`.

Aksi: tombol `Ubah` dengan ikon `Pencil`, dan tombol `Nonaktifkan`/`Aktifkan`. Keduanya minimal 48px.

Keadaan kosong: satu baris `Belum ada event promo. Buat event pertama untuk mulai.`

- [ ] **Step 3: Modal formulir**

Field: nama, tipe (`Persen`/`Nominal` sebagai dua tombol segmen), nilai dengan akhiran `%` atau `Rp`, tanggal mulai, tanggal selesai (`type="date"`). Tombol `Batal` dan `Simpan Event`.

Validasi ditampilkan setelah field disentuh atau saat submit, di bawah field terkait, warna `#9E1B16`. Tombol simpan nonaktif bila ada error.

- [ ] **Step 4: Verifikasi**

Run: `npm run lint`
Expected: bersih.

---

### Task 5: Kasir memilih event

**Files:**
- Modify: `src/components/PosScreen.tsx`

**Interfaces:**
- Consumes: `promoEvents`, `selectedPromoEventId`, `promoDiscount`, `manualDiscount`, `totalDiscount`, `onSelectPromoEvent`
- Removes: prop `effectiveDiscount`

- [ ] **Step 1: Props dan total**

Ganti `effectiveDiscount` dengan `manualDiscount`, `totalDiscount`, dan tambahkan props event. `grandTotal = Math.max(0, subtotal + jasaPasang - totalDiscount)`.

- [ ] **Step 2: Dropdown event**

Di atas baris diskon manual, tambahkan label `Event promo` dan `select` 48px:

- Opsi pertama `Tanpa event promo` dengan value `''`.
- Opsi event: `{name} · {discountType === 'persen' ? `${discountValue}%` : formatRupiah(discountValue)}`.
- Bila `promoEvents.length === 0`, ganti select dengan teks `Tidak ada event promo yang berlaku hari ini`.

- [ ] **Step 3: Ringkasan**

Baris `Promo {nama event}` muncul bila `promoDiscount > 0`, dengan `-{formatRupiah(promoDiscount)}` warna hijau. Baris `Diskon` memakai `manualDiscount`. Bila `totalDiscount === subtotal + jasaPasang` dan `promoDiscount + manualDiscount > totalDiscount`, tampilkan catatan kecil `Diskon dibatasi sampai subtotal + jasa`.

- [ ] **Step 4: Verifikasi**

Run: `npm run lint`
Expected: bersih.

---

### Task 6: Struk

**Files:**
- Modify: `src/components/ReceiptDrawer.tsx`

- [ ] **Step 1: Pisahkan baris promo dan manual**

Ganti blok diskon yang ada dengan:

```tsx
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
```

- [ ] **Step 2: Verifikasi**

Run: `npm run lint` lalu `npm run build`
Expected: keduanya sukses.

---

### Task 7: Pemeriksaan manual

**Files:** tidak ada perubahan.

- [ ] **Step 1: Jalankan aplikasi**

Run: `npm run dev`, buka `http://localhost:3000`, peran Manajer.

- [ ] **Step 2: Daftar cek**

1. Menu Event Promo muncul untuk manajer, tidak muncul untuk kasir.
2. Tiga event contoh tampil dengan status benar: Gowes Sehat berlaku hari ini, Akhir Pekan akan datang, Ramadan berakhir.
3. Buat event baru 20% mulai hari ini sampai tujuh hari ke depan, statusnya langsung berlaku hari ini.
4. Coba tanggal selesai sebelum tanggal mulai: muncul pesan kesalahan dan tombol simpan mati.
5. Nonaktifkan event Gowes Sehat: status berubah Nonaktif dan event hilang dari dropdown kasir.
6. Di kasir, pilih event Gowes Sehat 15% pada belanja 440.000: baris Promo muncul 66.000.
7. Tambah diskon manual 10%: baris Diskon 44.000, total potongan 110.000, total tagihan 330.000 sebelum PPN.
8. Isi diskon manual 100%: total potongan berhenti di 440.000, catatan batas muncul, total 0.
9. Nyalakan PPN: pajak dihitung dari total setelah semua potongan.
10. Selesaikan transaksi: struk menampilkan baris Promo dan Diskon terpisah, totalnya sesuai.
11. Buka transaksi lama tanpa promo: hanya baris Diskon yang muncul, tidak ada baris Promo kosong.

- [ ] **Step 3: Laporkan hasil**

Catat langkah yang gagal. Jangan menyatakan lulus untuk langkah yang belum dijalankan.
