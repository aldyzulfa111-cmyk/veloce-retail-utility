# Detail Metode Pembayaran Non-Tunai — Rencana Implementasi

> **Untuk pelaksana:** kerjakan berurutan. Tiap task berakhir dengan `npm run lint` bersih.

**Goal:** Tiap metode non-tunai (QRIS, Debit/EDC, Transfer) punya panel detail dan alur verifikasi sendiri, dan referensinya tersimpan sampai ke struk.

**Architecture:** `PaymentModal` jadi orkestrator yang menyimpan metode aktif, status terverifikasi, dan referensi. Tiap metode punya komponen panel sendiri di `src/components/payment/`, state internalnya lokal. Timer 5 menit dipakai bersama lewat satu hook.

**Tech Stack:** React 19, TypeScript, Vite, Tailwind v4, lucide-react. Tanpa dependensi baru.

**Spec:** `docs/superpowers/specs/2026-12-12-detail-metode-pembayaran-design.md`

## Global Constraints

- Tidak menambah dependensi. QR hanya pola placeholder, bukan kode yang bisa discan.
- Tanpa backend. Semua state lokal.
- Pakai token warna yang sudah ada: navy `#16324F`, biru muda `#EDF4FF` / `#E3EFFF`, oranye `#F59A23`, hijau `#12623A` di atas `#DDF3E6`, merah `#9E1B16` di atas `#FDE8E7`, abu `#526171`, border `#AAB7C4`. Radius `10px` (kontrol) dan `14px` (kartu/modal). Kelas `tnum` untuk semua angka.
- Tinggi minimum kontrol 48px, karena ini layar sentuh kasir.
- Teks antarmuka berbahasa Indonesia, tanpa tanda pisah em.
- Alur Tunai tidak diubah.
- Jangan commit apa pun. Pemilik repo yang memutuskan kapan commit.
- Repo belum punya test runner. Verifikasi memakai `npm run lint` (alias `tsc --noEmit`), `npm run build`, dan daftar cek manual di task terakhir.

## Review Focus

1. Timer habis bersamaan dengan proses cek status: hasil cek tidak boleh mengubah status jadi terverifikasi setelah kedaluwarsa.
2. Ganti metode setelah terverifikasi: referensi metode lama tidak boleh ikut tersimpan.
3. Panel di-unmount saat modal ditutup di tengah proses: tidak ada `setState` yang jalan setelah unmount.
4. Clipboard ditolak browser atau konteks non-HTTPS: tombol salin memberi tahu gagal, bukan diam.
5. Input kartu menerima huruf, spasi, atau lebih dari 4 digit: hanya angka, maksimal 4.

---

### Task 1: Field referensi pada transaksi

**Files:**
- Modify: `src/types/retail.ts:97-99`
- Modify: `src/App.tsx:316-350`
- Modify: `src/components/PaymentModal.tsx:6-11`

**Interfaces:**
- Produces: `Transaction.paymentReference?: string`
- Produces: `onConfirmPayment(method: PaymentMethod, amountPaid: number, changeAmount: number, paymentReference?: string)`
- Produces: `handleConfirmPayment(method, amountPaid, changeAmount, paymentReference?)` di `App.tsx`

- [ ] **Step 1: Tambah field opsional di `Transaction`**

Sisipkan `paymentReference?: string;` setelah `changeAmount` di `src/types/retail.ts`. Opsional supaya transaksi lama dan transaksi Tunai tetap valid.

- [ ] **Step 2: Teruskan lewat `App.tsx`**

`handleConfirmPayment` menerima parameter keempat opsional, lalu masukkan ke objek `newTransaction` sebagai `paymentReference`. Gunakan shorthand, bukan `paymentReference: paymentReference`.

- [ ] **Step 3: Sesuaikan tipe prop `PaymentModal`**

Tambahkan parameter keempat pada tipe `onConfirmPayment`. Pemanggilan tombol di baris 194 boleh tetap 3 argumen pada tahap ini.

- [ ] **Step 4: Verifikasi**

Run: `npm run lint`
Expected: keluar tanpa error. Kalau muncul "Expected 4 arguments", kembalikan parameter keempat jadi opsional.

---

### Task 2: Hook hitung mundur

**Files:**
- Create: `src/hooks/useCountdown.ts`

**Interfaces:**
- Produces: `useCountdown(totalSeconds: number): { remaining: number; isExpired: boolean; reset: () => void }`
- Produces: `formatCountdown(seconds: number): string` (contoh `04:59`, `00:00`)

- [ ] **Step 1: Tulis hook**

Simpan `deadline` di state sebagai `Date.now() + totalSeconds * 1000`. `setInterval` 250 ms menghitung `Math.max(0, Math.ceil((deadline - Date.now()) / 1000))`. Hentikan interval saat `remaining === 0`. `reset()` memasang deadline baru dan menyalakan interval lagi. Bersihkan interval di cleanup `useEffect`.

- [ ] **Step 2: Tulis `formatCountdown`**

`String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0')`.

- [ ] **Step 3: Verifikasi**

Run: `npm run lint`
Expected: tanpa error. Hook belum dipakai, jadi tidak ada perilaku yang bisa diuji di sini.

---

### Task 3: Panel QRIS

**Files:**
- Create: `src/components/payment/QrisPanel.tsx`
- Modify: `src/hooks/useCountdown.ts` (tanpa perubahan, hanya dipakai)

**Interfaces:**
- Consumes: `useCountdown`, `formatCountdown`
- Produces: `QrisPanelProps { totalAmount: number; onVerified: (reference: string) => void }`
- Produces: `export function QrisPanel(props: QrisPanelProps)`
- Referensi yang dilaporkan: `QRIS · Ref ${refCode}`

- [ ] **Step 1: Susun pola QR placeholder**

Render `div` 168x168 dengan border `#AAB7C4`, radius `10px`, padding 8, berisi grid 21x21 `div`. Isi tiap sel ditentukan fungsi deterministik dari `refCode` (jumlahkan char code, pakai modulo untuk memilih gelap/terang), lalu timpa tiga kotak finder 7x7 di kiri atas, kanan atas, kiri bawah agar bentuknya terbaca sebagai QR. Warna sel gelap `#16324F`, sel terang transparan. Tambahkan `role="img"` dan `aria-label="Kode QR pembayaran, contoh tampilan"`.

- [ ] **Step 2: Buat kode referensi**

`const makeRef = (total: number) => 'QRIS-' + total + '-' + Math.random().toString(36).slice(2, 6).toUpperCase()`. Inisialisasi lewat `useState(() => makeRef(totalAmount))`.

- [ ] **Step 3: Susun isi panel**

Urutan: judul `Pindai Kode QRIS`, kotak QR, teks kode referensi dengan `tnum`, chip `Berlaku {formatCountdown(remaining)}` memakai `tnum`, lalu tombol **Cek Status Pembayaran**. Tidak ada tombol salin di panel ini; salin hanya ada di panel Transfer sesuai desain. Saat status `memeriksa`, tombol menampilkan spinner dan `disabled`.

- [ ] **Step 4: Alur verifikasi**

State `status: 'menunggu' | 'memeriksa' | 'terverifikasi' | 'kedaluwarsa'`. Klik cek status: set `memeriksa`, `setTimeout` 1500 ms, lalu jika `!isExpired` set `terverifikasi` dan panggil `onVerified('QRIS · Ref ' + refCode)`. Simpan id timer di `useRef`, bersihkan di cleanup.

- [ ] **Step 5: Tampilan terverifikasi dan kedaluwarsa**

Terverifikasi: ganti tombol dengan kartu hijau (`#DDF3E6` / `#12623A`) berisi `Pembayaran diterima` dan jam terima dari `new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })`.
Kedaluwarsa: kartu merah (`#FDE8E7` / `#9E1B16`) `Kode kedaluwarsa` plus tombol **Buat Ulang Kode** yang memanggil `reset()` dan `setRefCode(makeRef(totalAmount))`.

- [ ] **Step 6: Verifikasi**

Run: `npm run lint`
Expected: tanpa error.

---

### Task 4: Panel Debit / EDC

**Files:**
- Create: `src/components/payment/DebitPanel.tsx`

**Interfaces:**
- Produces: `DebitPanelProps { totalAmount: number; onVerified: (reference: string) => void }`
- Referensi yang dilaporkan: `${terminalId} · Kartu ****${last4}`

- [ ] **Step 1: Pilihan terminal**

Tetapkan `const TERMINALS = [{ id: 'EDC-01', label: 'Kasir Utama' }, { id: 'EDC-02', label: 'Kasir Servis' }]`. Render dua kartu pilihan bergaya sama dengan tombol metode di `PaymentModal` (aktif: navy, nonaktif: putih border `#AAB7C4`), masing-masing menampilkan id tebal dan label kecil.

- [ ] **Step 2: Input 4 digit**

Input `inputMode="numeric"`, `value={last4}`, `onChange` hanya menyimpan `e.target.value.replace(/\D/g, '').slice(0, 4)`. Di bawah input, tampilkan teks bantuan; jika `last4.length === 4` tampilkan `**** {last4}` dengan `tnum`.

- [ ] **Step 3: Tombol verifikasi**

**Verifikasi Kartu** `disabled` selama `!terminal || last4.length !== 4 || status !== 'menunggu'`. Klik: `memeriksa`, 1500 ms, `terverifikasi`, panggil `onVerified`.

- [ ] **Step 4: Status**

Terverifikasi: kartu hijau `Kartu terverifikasi · ****{last4}`. Tidak ada state kedaluwarsa. Kalau terminal atau digit diubah setelah terverifikasi, kembalikan status ke `menunggu` supaya tombol Selesai ikut mati lagi.

- [ ] **Step 5: Verifikasi**

Run: `npm run lint`
Expected: tanpa error.

---

### Task 5: Panel Transfer Bank

**Files:**
- Create: `src/components/payment/TransferPanel.tsx`

**Interfaces:**
- Consumes: `useCountdown`, `formatCountdown`
- Produces: `TransferPanelProps { totalAmount: number; onVerified: (reference: string) => void }`
- Produces: `buildVirtualAccount(bankCode: string, total: number): string` (diekspor dari file ini)
- Referensi yang dilaporkan: `${bank.label} · VA ${formattedVa}`

- [ ] **Step 1: Daftar bank dan nomor VA**

`const BANKS = [{ code: '01', label: 'BCA' }, { code: '02', label: 'Mandiri' }, { code: '03', label: 'BRI' }, { code: '04', label: 'BNI' }]`. `buildVirtualAccount` menghasilkan `'8808' + bankCode + String(total).padStart(10, '0')` lalu disisipi spasi tiap 4 digit, jadi bentuknya `8808 0102 9500 00`. Hasil harus selalu 16 digit.

- [ ] **Step 2: Pilihan bank**

Grid 2 kolom. Sebelum ada bank terpilih, area VA menampilkan petunjuk `Pilih bank untuk melihat nomor tujuan`. Setelah dipilih, tampilkan nomor VA besar dengan `tnum`, `select-all`, dan tombol **Salin Nomor VA**.

- [ ] **Step 3: Tombol salin**

`navigator.clipboard.writeText(vaDigits)` di dalam `try`. Sukses: label berubah `Tersalin` 2 detik. Gagal: label `Gagal menyalin, salin manual`. Bersihkan timeout di cleanup.

- [ ] **Step 4: Timer dan verifikasi**

Timer mulai saat bank pertama kali dipilih (`useCountdown` hanya diaktifkan setelah bank ada; cara paling sederhana: panggil hook dengan 300 detik dan mulai hitung dari mount, reset saat bank berubah). Timer habis: `kedaluwarsa`, tampilkan tombol **Buat Ulang Nomor VA** yang memanggil `reset()`.
Tombol **Cek Status Transfer** aktif hanya jika bank dipilih dan status `menunggu`. Klik: 1500 ms, lalu `terverifikasi` dan `onVerified` jika timer belum habis.

- [ ] **Step 5: Verifikasi**

Run: `npm run lint`
Expected: tanpa error.

---

### Task 6: Integrasi di `PaymentModal`

**Files:**
- Modify: `src/components/PaymentModal.tsx`

**Interfaces:**
- Consumes: `QrisPanel`, `DebitPanel`, `TransferPanel`
- Produces: `onConfirmPayment` dipanggil dengan `(method, amountPaid, changeAmount, reference)`

- [ ] **Step 1: Tambah state orkestrator**

`const [verifiedReference, setVerifiedReference] = useState<string | null>(null)`. Reset ke `null` di handler pemilihan metode, sebelum `setMethod`.

- [ ] **Step 2: Hitung status tombol**

`const canFinish = method === 'Tunai' ? isSufficient : verifiedReference !== null;` Pakai `canFinish` untuk `disabled`. Saat mengonfirmasi, kirim `verifiedReference ?? undefined` sebagai argumen keempat.

- [ ] **Step 3: Render panel**

Ganti blok `method === 'Tunai' ? (...) : (...)` supaya cabang non-tunai memilih panel: `method === 'QRIS'` → `QrisPanel`, `'Debit / EDC'` → `DebitPanel`, `'Transfer Bank'` → `TransferPanel`. Semuanya menerima `totalAmount` dan `onVerified={setVerifiedReference}`. Karena hanya satu panel yang ter-render, state internal panel otomatis hilang saat metode berganti.

- [ ] **Step 4: Verifikasi**

Run: `npm run lint`
Expected: tanpa error.
Run: `npm run dev`, buka layar kasir, tambahkan item, buka modal. Cek: QRIS menampilkan QR dan timer berjalan; ganti ke Debit, tombol Selesai kembali mati; verifikasi kartu, tombol aktif.

---

### Task 7: Tampilkan referensi di struk

**Files:**
- Modify: `src/components/ReceiptDrawer.tsx:150-168`

**Interfaces:**
- Consumes: `transaction.paymentReference`

- [ ] **Step 1: Tambah baris**

Di dalam blok `space-y-1` yang memuat Metode Bayar, tambahkan baris bersyarat `{transaction.paymentReference && (...)}` dengan label `Referensi` bergaya sama seperti baris `Dibayar`, nilainya `font-semibold tnum` (VA dan 4 digit kartu lebih enak dibaca monospace-ish).

- [ ] **Step 2: Verifikasi**

Run: `npm run lint`
Expected: tanpa error.

---

### Task 8: Referensi pada data contoh

**Files:**
- Modify: `src/data/initialData.ts` (transaksi `trx-1001`, `trx-1003`, `trx-1004`)

**Interfaces:**
- Consumes: `Transaction.paymentReference`

- [ ] **Step 1: Isi tiga transaksi non-tunai**

- `trx-1001` (QRIS, total 440000): `paymentReference: 'QRIS · Ref QRIS-440000-K7M2'`
- `trx-1003` (Debit / EDC, total 920000): `paymentReference: 'EDC-02 · Kartu ****4242'`
- `trx-1004` (Transfer Bank, total 385000): `paymentReference: 'BCA · VA 8808 0138 5000 3850'`

Tambahkan setelah `changeAmount` pada masing-masing objek. Transaksi Tunai `trx-1002` tidak diberi field.

- [ ] **Step 2: Verifikasi**

Run: `npm run lint` lalu `npm run build`
Expected: keduanya sukses, tidak ada error TypeScript.

---

### Task 9: Pemeriksaan manual

**Files:** tidak ada perubahan.

- [ ] **Step 1: Jalankan aplikasi**

Run: `npm run dev`, buka `http://localhost:3000`.

- [ ] **Step 2: Jalankan daftar cek**

1. Tambah item, buka pembayaran, pilih QRIS: QR tampil, timer mulai dari 05:00, tombol Selesai mati.
2. Klik Cek Status: spinner sekitar 1,5 detik, lalu kartu hijau dan tombol Selesai aktif.
3. Tunggu timer habis (atau kecilkan durasi sementara): status jadi Kedaluwarsa, tombol Selesai mati lagi, Buat Ulang Kode mengembalikan timer.
4. Ganti ke Debit: tombol Selesai mati, referensi QRIS tidak terbawa. Verifikasi dengan terminal + 4 digit, tombol aktif.
5. Ganti ke Transfer: pilih bank, nomor VA muncul 16 digit, tombol Salin menampilkan Tersalin. Cek status sampai hijau.
6. Selesaikan transaksi, buka struk: baris Referensi muncul dan tidak muncul di transaksi Tunai.
7. Tutup modal saat spinner berjalan: tidak ada error di konsol.
8. Buka riwayat, klik Lihat Struk pada transaksi lama QRIS/Debit/Transfer: referensi contoh tampil.

- [ ] **Step 3: Laporkan hasil**

Catat langkah yang gagal beserta kondisi layar. Jangan melaporkan lulus untuk langkah yang belum dijalankan.
