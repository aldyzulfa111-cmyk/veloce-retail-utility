# Ringkasan Shift per Kasir — Rencana Implementasi

> **Untuk pelaksana:** kerjakan berurutan. Tiap task berakhir dengan `npm run lint` bersih.

**Goal:** Manajer bisa membandingkan performa tiap kasir langsung di layar Ringkasan Shift.

**Architecture:** Satu komponen tabel dengan fungsi pengelompokan murni di file sendiri. `ShiftSummaryScreen` memanggil fungsi itu dan merender bagian baru hanya untuk peran manajer. `App` meneruskan daftar kasir.

**Tech Stack:** React 19, TypeScript, Vite, Tailwind v4, lucide-react. Tanpa dependensi baru.

**Spec:** `docs/superpowers/specs/2026-12-12-ringkasan-per-kasir-design.md`

## Global Constraints

- Pengelompokan memakai `Transaction.cashierName`, dibandingkan tanpa peduli huruf besar-kecil. Tidak ada perubahan pada `Transaction`.
- Token warna: navy `#16324F`, `#245477`, `#E3EFFF`, `#AEC9ED`, oranye `#F59A23`, hijau `#12623A` di atas `#DDF3E6`, abu `#526171`, border `#AAB7C4`, latar `#F5F7FA`.
- Angka memakai `formatRupiah` dari `src/utils/format.ts` dan kelas `tnum`, rata kanan.
- Bagian ini hanya dirender untuk `role === 'manajer'`.
- Tinggi minimum kontrol 48px. Tidak ada tombol aksi di tabel ini.
- Jangan commit. Pemilik repo yang memutuskan kapan commit.
- Belum ada test runner. Verifikasi memakai `npm run lint`, `npm run build`, dan daftar cek manual.

## Review Focus

1. Transaksi atas nama kasir yang sudah nonaktif: barisnya tetap muncul lengkap dengan kodenya, bukan hilang.
2. Nama transaksi yang tidak ada di daftar kasir: muncul sebagai baris tanpa kode, angkanya tetap dihitung.
3. Nama yang hanya berbeda huruf besar-kecil (`dimas pratama`): digabung ke baris yang sama.
4. Semua omzet nol: tidak ada label `Omzet tertinggi`, tabel tetap tampil dengan baris kasir aktif.
5. Rata-rata saat kasir hanya punya transaksi void: Rp 0, bukan pembagian nol.

---

### Task 1: Fungsi pengelompokan

**Files:**
- Create: `src/components/CashierPerformanceTable.tsx`

**Interfaces:**
- Produces: `CashierPerformanceRow { key: string; name: string; code: string | null; role: UserRole | null; completedCount: number; revenue: number; averageBasket: number; voidCount: number; isTop: boolean }`
- Produces: `CashierPerformanceTotal { completedCount: number; revenue: number; averageBasket: number; voidCount: number }`
- Produces: `buildCashierPerformance(cashiers: Cashier[], transactions: Transaction[]): { rows: CashierPerformanceRow[]; total: CashierPerformanceTotal }`

- [ ] **Step 1: Kumpulkan angka per nama**

Buat `Map<string, { count: number; revenue: number; voidCount: number }>` dengan kunci `cashierName.trim().toLowerCase()`. Transaksi `Selesai` menambah `count` dan `revenue`; transaksi `Void` menambah `voidCount`.

- [ ] **Step 2: Susun baris**

Kandidat baris berasal dari `cashiers` yang `isActive` atau punya entri di map. Kasir nonaktif yang punya transaksi tetap ikut agar kodenya tidak hilang. Setelah itu, tambahkan nama dari map yang tidak cocok dengan kasir mana pun sebagai baris dengan `code: null`, `role: null`, dan `key: 'name:' + nama`.

`averageBasket` = `revenue / completedCount` bila `completedCount > 0`, selain itu `0`.

- [ ] **Step 3: Urutkan dan tandai**

Urutkan `revenue` menurun, lalu `name.localeCompare(namaLain, 'id')`. Set `isTop` hanya pada baris pertama bila `revenue > 0`.

- [ ] **Step 4: Hitung total**

Jumlahkan seluruh baris untuk `completedCount`, `revenue`, dan `voidCount`; `averageBasket` dihitung dari total, bukan rata-rata dari rata-rata.

- [ ] **Step 5: Verifikasi**

Run: `npm run lint`
Expected: tanpa error. Komponen belum dirender.

---

### Task 2: Komponen tabel

**Files:**
- Modify: `src/components/CashierPerformanceTable.tsx`

**Interfaces:**
- Produces: `CashierPerformanceTableProps { rows: CashierPerformanceRow[]; total: CashierPerformanceTotal }`
- Produces: `export function CashierPerformanceTable(props)`

- [ ] **Step 1: Kepala bagian**

Pembungkus `bg-white border border-[#AAB7C4] rounded-[10px] overflow-hidden`, mengikuti panel lain di layar ini. Kepala berlatar `#16324F`, teks putih: judul `Performa per Kasir` dan keterangan kecil jumlah baris.

- [ ] **Step 2: Tabel**

Bungkus dengan `overflow-x-auto`, tabel `min-w-[720px]`. Kepala kolom latar `#F5F7FA`: Kasir, Selesai, Omzet, Rata-rata, Void. Tiga kolom angka rata kanan. Baris memakai `divide-y divide-[#AAB7C4]`.

Kolom Kasir berisi nama tebal, dan baris kecil `{code} · {role}` bila `code` tidak null. Baris dengan `isTop` mendapat label kecil `Omzet tertinggi` berlatar `#E3EFFF` di samping nama.

- [ ] **Step 3: Kaki tabel**

Baris Total berlatar `#F5F7FA`, teks tebal, memakai `total`. Tanpa label `Omzet tertinggi`.

- [ ] **Step 4: Keadaan kosong**

Bila `rows.length === 0`, tampilkan satu baris `Belum ada kasir aktif maupun transaksi untuk direkap.` dengan `colSpan={5}`.

- [ ] **Step 5: Verifikasi**

Run: `npm run lint`
Expected: tanpa error.

---

### Task 3: Sambungkan ke layar Ringkasan Shift

**Files:**
- Modify: `src/components/ShiftSummaryScreen.tsx` (props di baris 13-19, impor, dan render setelah KPI grid)
- Modify: `src/App.tsx` (pemanggilan `ShiftSummaryScreen`)

**Interfaces:**
- Consumes: `CashierPerformanceTable`, `buildCashierPerformance`
- Produces: prop baru `cashiers: Cashier[]` pada `ShiftSummaryScreenProps`

- [ ] **Step 1: Teruskan daftar kasir**

Di `App.tsx`, tambahkan `cashiers={cashiers}` pada `<ShiftSummaryScreen />`. Tambahkan `cashiers: Cashier[]` ke tipe props dan destructuring di `ShiftSummaryScreen`.

- [ ] **Step 2: Hitung dan render**

`const performance = useMemo(() => buildCashierPerformance(cashiers, transactions), [cashiers, transactions]);`

Render `{role === 'manajer' && (<CashierPerformanceTable rows={performance.rows} total={performance.total} />)}` tepat setelah penutup grid KPI, sebelum `<ShiftCharts />`.

- [ ] **Step 3: Verifikasi**

Run: `npm run lint` lalu `npm run build`
Expected: keduanya sukses.

---

### Task 4: Pemeriksaan manual

**Files:** tidak ada perubahan.

- [ ] **Step 1: Jalankan aplikasi**

Run: `npm run dev`, buka `http://localhost:3000`, masuk ke Ringkasan Shift.

- [ ] **Step 2: Daftar cek**

1. Mode kasir: bagian Performa per Kasir tidak ada di DOM.
2. Mode manajer: tabel muncul tepat di bawah empat kartu KPI, di atas grafik.
3. Dengan empat transaksi contoh, Dimas tampil dengan 4 transaksi selesai dan omzet yang sama dengan kartu Omzet Penjualan Bersih, plus label Omzet tertinggi.
4. Andi dan Sinta tampil dengan 0 transaksi dan Rp 0.
5. Selesaikan satu transaksi baru sebagai Sinta, kembali ke Ringkasan Shift: Sinta naik ke atas bila omzetnya terbesar, dan baris Total bertambah sesuai.
6. Void satu transaksi Dimas: omzet Dimas turun, angka Void bertambah, baris Total ikut berubah.
7. Perkecil jendela ke lebar ponsel: tabel bisa digeser horizontal tanpa memotong teks.

- [ ] **Step 3: Laporkan hasil**

Catat langkah yang gagal. Jangan menyatakan lulus untuk langkah yang belum dijalankan.
