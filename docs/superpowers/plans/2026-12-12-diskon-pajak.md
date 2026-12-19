# Diskon Persen & Pajak PPN — Rencana Implementasi

> **Untuk pelaksana:** kerjakan berurutan. Tiap task berakhir dengan `npm run lint` bersih.

**Goal:** Diskon bisa diisi Rp atau %, PPN 11% bisa dinyalakan di modal pembayaran, dan pajak tercatat di struk, laporan, serta ekspor.

**Architecture:** Perhitungan uang tetap di `App.tsx` sebagai satu-satunya sumber. `PosScreen` menampilkan nilai jadi, `PaymentModal` menampilkan rincian dan mengembalikan metode bayar. Pajak disimpan di `Transaction`.

**Tech Stack:** React 19, TypeScript, Vite, Tailwind v4, lucide-react, jspdf + jspdf-autotable (sudah ada).

**Spec:** `docs/superpowers/specs/2026-12-12-diskon-pajak-design.md`

## Global Constraints

- Urutan hitung: `dasar = subtotal + jasaPasang`; `diskon` dari `dasar`; `sebelumPajak = dasar - diskon`; `pajak = round(sebelumPajak * tarif / 100)` bila aktif; `total = sebelumPajak + pajak`.
- Diskon persen dibatasi 0 sampai 100. Diskon nominal dibatasi maksimal `dasar`. Tarif PPN dibatasi 0 sampai 100. Semua pembulatan `Math.round`.
- Nilai diskon yang disimpan ke transaksi selalu nominal rupiah.
- Token warna: navy `#16324F`, `#245477`, `#E3EFFF`, `#AEC9ED`, oranye `#F59A23`, hijau `#12623A` di atas `#DDF3E6`, merah `#9E1B16` di atas `#FDE8E7`, abu `#526171`, border `#AAB7C4`, latar `#F5F7FA`.
- Kontrol minimum 48px. Angka memakai `tnum`.
- Tidak ada dependensi baru, tidak ada localStorage baru.
- Jangan commit.

## Review Focus

1. Transaksi lama di localStorage tanpa `taxAmount`: halaman tidak error, tidak menampilkan baris PPN.
2. Toggle PPN dinyalakan saat nominal tunai sudah diketik: isian kembali ke total baru, status tidak pernah "kurang bayar" karena angka lama.
3. Semua panel non-tunai (QRIS, EDC, Transfer) memakai total setelah pajak, sehingga nominal yang diminta sama dengan total di footer modal.
4. Diskon persen 100%: total sebelum pajak 0, PPN 0, tombol bayar non-tunai tetap bisa diverifikasi dengan nominal Rp 0 tanpa pembagian nol di QR/VA.
5. Ringkasan Shift dan ekspor memakai `total` yang sudah termasuk pajak, dan kolom pajak bisa direkonsiliasi: `subtotal + jasa - diskon + pajak = total`.

---

### Task 1: Tipe dan perhitungan di App

**Files:**
- Modify: `src/types/retail.ts` (interface `Transaction`, setelah `diskon`)
- Modify: `src/App.tsx` (state di sekitar baris 94, perhitungan di sekitar baris 191, `handleClearCart` baris 331, `handleConfirmPayment` baris 428, reset baris 525)

**Interfaces:**
- Produces: `taxRate: number; taxAmount: number` pada `Transaction`
- Produces: `PosScreenProps` baru `diskonMode: 'nominal' | 'persen'`, `diskonValue: number`, `effectiveDiscount: number`, `onSetDiskonMode`, `onSetDiskonValue`
- Produces: `PaymentModalProps` baru `subtotalBeforeTax`, `taxEnabled`, `taxRate`, `taxAmount`, `onToggleTax`, `onChangeTaxRate`

- [ ] **Step 1: Tambah field transaksi**

```ts
diskon: number;
taxRate: number;
taxAmount: number;
total: number;
```

- [ ] **Step 2: Ganti state diskon**

```ts
const [diskonMode, setDiskonMode] = useState<'nominal' | 'persen'>('nominal');
const [diskonValue, setDiskonValue] = useState<number>(0);
const [taxEnabled, setTaxEnabled] = useState(false);
const [taxRate, setTaxRate] = useState(11);
```

- [ ] **Step 3: Ganti blok perhitungan**

```ts
const discountBase = cartSubtotal + jasaPasang;
const clampedRate = Math.min(100, Math.max(0, taxRate));
const effectiveDiscount =
  diskonMode === 'persen'
    ? Math.min(Math.round((discountBase * Math.min(100, Math.max(0, diskonValue))) / 100), discountBase)
    : Math.min(Math.max(0, diskonValue), discountBase);
const totalBeforeTax = Math.max(0, discountBase - effectiveDiscount);
const taxAmount = taxEnabled ? Math.round((totalBeforeTax * clampedRate) / 100) : 0;
const cartGrandTotal = totalBeforeTax + taxAmount;
```

Hapus `const effectiveDiscount = Math.min(diskon, ...)` yang lama.

- [ ] **Step 4: Reset dan simpan**

`handleClearCart`: ganti `setDiskon(0)` dengan `setDiskonValue(0)`, `setDiskonMode('nominal')`, `setTaxEnabled(false)`. Tarif tidak direset.

Di `newTransaction`: tambahkan `taxRate: taxEnabled ? clampedRate : 0` dan `taxAmount` sebelum `total: cartGrandTotal`.

- [ ] **Step 5: Sambungkan props**

`PosScreen`: ganti `diskon={diskon}` / `onSetDiskon={setDiskon}` dengan `diskonMode`, `diskonValue`, `effectiveDiscount`, `onSetDiskonMode={setDiskonMode}`, `onSetDiskonValue={setDiskonValue}`. Modal pembayaran tetap menerima `totalAmount={cartGrandTotal}` ditambah `subtotalBeforeTax={totalBeforeTax}`, `taxEnabled`, `taxRate={clampedRate}`, `taxAmount`, `onToggleTax={setTaxEnabled}`, `onChangeTaxRate={setTaxRate}`.

- [ ] **Step 6: Verifikasi**

Run: `npm run lint`
Expected: error hanya di `PosScreen`/`PaymentModal` karena props belum diubah. Kalau perhitungan dugaan Anda meleset, `tsc` akan menunjukkannya di task berikutnya.

---

### Task 2: Kontrol diskon di keranjang

**Files:**
- Modify: `src/components/PosScreen.tsx` (props baris 20-36, destructuring 41-63, kalkulasi 121-126, footer 419-466)

- [ ] **Step 1: Ganti props**

Hapus `diskon` dan `onSetDiskon`; tambahkan:

```ts
diskonMode: 'nominal' | 'persen';
diskonValue: number;
effectiveDiscount: number;
onSetDiskonMode: (mode: 'nominal' | 'persen') => void;
onSetDiskonValue: (value: number) => void;
```

Hapus `const effectiveDiscount = Math.min(diskon, subtotal + jasaPasang);` lalu pakai prop. `grandTotal` menjadi `Math.max(0, subtotal + jasaPasang - effectiveDiscount)`.

- [ ] **Step 2: Baris diskon**

Satu baris berisi label `Diskon`, dua tombol segmen `Rp` dan `%` (48px, aktif navy), dan input selebar 36. Mode `nominal`: input berisi `diskonValue` rupiah, label kecil `Rp`. Mode `persen`: input berisi `diskonValue`, label `%`, maksimum 100.

Saat mode persen, tampilkan tiga tombol preset `5%`, `10%`, `20%` yang memanggil `onSetDiskonValue`. Saat nominal, tidak ada preset.

- [ ] **Step 3: Ringkasan**

Baris `Diskon` menampilkan `-{formatRupiah(effectiveDiscount)}` seperti sekarang. Di bawah baris Total Tagihan, tambahkan catatan kecil abu-abu: `PPN dihitung saat pembayaran`.

- [ ] **Step 4: Verifikasi**

Run: `npm run lint`
Expected: bersih untuk `PosScreen`. Kalau `PaymentModal` belum diubah, error props masih tersisa di sana.

---

### Task 3: PPN di modal pembayaran

**Files:**
- Modify: `src/components/PaymentModal.tsx` (impor, props 10-20, state 41, perhitungan 44-51, UI setelah header 82-130, panel 180-196)

- [ ] **Step 1: Props baru**

```ts
subtotalBeforeTax: number;
taxEnabled: boolean;
taxRate: number;
taxAmount: number;
onToggleTax: (enabled: boolean) => void;
onChangeTaxRate: (rate: number) => void;
```

- [ ] **Step 2: Sinkronkan uang tunai**

Tambahkan `useEffect`:

```ts
useEffect(() => {
  setCashInput(String(totalAmount));
}, [totalAmount]);
```

- [ ] **Step 3: Baris PPN**

Tempatkan di atas kotak Total Tagihan, di dalam kartu `bg-white border border-[#AAB7C4] rounded-[10px] p-4`:

- Kiri: teks tebal `PPN`, keterangan kecil `Dasar {formatRupiah(subtotalBeforeTax)}`.
- Kanan: input tarif selebar 64px dengan akhiran `%`, lalu tombol switch.

Switch memakai `role="switch"`, `aria-checked={taxEnabled}`, `aria-label="Aktifkan PPN"`, jalur aktif navy dan titik bergeser. `onChange` input: angka saja, kosong dianggap 0, panggil `onChangeTaxRate(Math.min(100, nilai))`.

Saat `taxEnabled`, tampilkan baris rincian di bawahnya: `PPN {taxRate}%` dan `+{formatRupiah(taxAmount)}`.

- [ ] **Step 4: Total dan panel**

Total Tagihan dan semua perhitungan tunai memakai `totalAmount` yang sudah termasuk pajak. Pastikan `QrisPanel`, `DebitPanel`, dan `TransferPanel` tetap menerima `totalAmount` tersebut.

- [ ] **Step 5: Verifikasi**

Run: `npm run lint`
Expected: bersih. `npm run build` belum perlu.

---

### Task 4: Struk

**Files:**
- Modify: `src/components/ReceiptDrawer.tsx` (setelah blok diskon, sebelum Total Pembayaran)

- [ ] **Step 1: Baris PPN**

```tsx
{transaction.taxAmount > 0 && (
  <div className="flex justify-between gap-4">
    <span className="text-[#526171]">PPN {transaction.taxRate}%</span>
    <span className="font-semibold text-[#17212B] tnum">
      +{formatRupiah(transaction.taxAmount)}
    </span>
  </div>
)}
```

Gunakan `>` 0 supaya data lama tanpa field ini tidak menampilkan `NaN`.

- [ ] **Step 2: Verifikasi**

Run: `npm run lint`
Expected: bersih.

---

### Task 5: Ringkasan Shift dan ekspor

**Files:**
- Modify: `src/components/ShiftSummaryScreen.tsx` (memo `summary` baris 33-113, kartu omzet)
- Modify: `src/utils/exportTransactions.ts` (header CSV dan sel, ringkasan PDF, rincian PDF)
- Modify: `src/data/initialData.ts` (empat transaksi)

- [ ] **Step 1: Total pajak di ringkasan**

Tambahkan ke `summary`:

```ts
totalTax: completed.reduce((s, t) => s + (t.taxAmount ?? 0), 0),
```

Di kartu `Omzet Penjualan Bersih`, di bawah baris transaksi, tambahkan baris kecil `Termasuk PPN {formatRupiah(summary.totalTax)}` hanya bila `totalTax > 0`.

- [ ] **Step 2: CSV**

Sisipkan `'Pajak (Rp)'` setelah `'Diskon (Rp)'` pada `baseHeaders`, dan `trx.taxAmount` setelah `trx.diskon` pada `baseCells`.

- [ ] **Step 3: PDF**

Pada `adjustmentParts`, tambahkan `if (trx.taxAmount > 0) adjustmentParts.push('+' + formatRupiah(trx.taxAmount));` setelah diskon. Pada baris keterangan ringkasan (`Total baris data diekspor...`), tambahkan `· PPN terkumpul: {formatRupiah(total pajak transaksi selesai)}` bila lebih dari 0.

- [ ] **Step 4: Data contoh**

Hitung ulang dengan rumus tetap, tambahkan `taxRate: 11` dan `taxAmount`:

| Transaksi | Dasar | Pajak | Total baru | Nominal dibayar | Referensi |
|---|---|---|---|---|---|
| `trx-1001` | 440.000 | 48.400 | 488.400 | 488.400 | `QRIS · Ref QRIS-488400-K7M2` |
| `trx-1002` | 96.000 | 10.560 | 106.560 | 110.000 (kembalian 3.440) | tetap |
| `trx-1003` | 920.000 | 101.200 | 1.021.200 | 1.021.200 | tetap |
| `trx-1004` | 385.000 | 42.350 | 427.350 | 427.350 | `BCA · VA 8808 0100 0042 7350` |

Nomor VA memakai `buildVirtualAccount('01', 427350)`.

- [ ] **Step 5: Verifikasi**

Run: `npm run lint` lalu `npm run build`
Expected: keduanya sukses.

---

### Task 6: Pemeriksaan manual

**Files:** tidak ada perubahan.

- [ ] **Step 1: Jalankan aplikasi**

Run: `npm run dev`, buka `http://localhost:3000`.

- [ ] **Step 2: Daftar cek**

1. Diskon nominal: isi 50.000 pada belanja 440.000, total tagihan 390.000.
2. Ganti ke `%`, tekan preset 10: diskon 44.000, total 396.000.
3. Isi persen 150 lewat ketikan: dibatasi 100%, total 0.
4. Buka modal pembayaran, nyalakan PPN: Dasar 396.000, PPN 43.560, Total 439.560. Uang tunai ikut berubah.
5. Ubah tarif jadi 12: PPN 47.520, total 443.520.
6. Ketik nominal tunai 500.000, lalu matikan PPN: nominal kembali ke total tanpa pajak, kembalian dihitung dari angka baru.
7. Pilih QRIS dengan PPN aktif: nominal QR menyebut total termasuk pajak.
8. Selesaikan transaksi, cek struk: Subtotal, Jasa, Diskon, PPN 11%, Total. Riwayat menampilkan hal yang sama.
9. Ringkasan Shift: omzet naik sebesar pajak, keterangan `Termasuk PPN` muncul, Performa per Kasir ikut naik.
10. Unduh CSV: kolom `Pajak (Rp)` terisi. Unduh PDF: rincian baris memuat PPN dan ringkasan kepala menyebut pajak terkumpul.
11. Buka transaksi contoh: total 488.400, PPN 48.400, referensi QRIS sesuai.
12. Muat ulang aplikasi dengan transaksi lama di localStorage yang belum punya `taxAmount`: tidak ada error dan tidak ada baris PPN palsu.

- [ ] **Step 3: Laporkan hasil**

Catat langkah yang gagal. Jangan menyatakan lulus untuk langkah yang belum dijalankan.
