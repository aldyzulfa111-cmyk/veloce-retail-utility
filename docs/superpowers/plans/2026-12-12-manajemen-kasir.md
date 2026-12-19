# Manajemen Kasir — Rencana Implementasi

> **Untuk pelaksana:** kerjakan berurutan. Tiap task berakhir dengan `npm run lint` bersih.

**Goal:** Kasir jadi data yang bisa ditambah dan diubah lewat halaman sendiri, dan tiap transaksi tercatat atas nama kasir yang sedang bertugas.

**Architecture:** Data kasir hidup di `App.tsx` dan localStorage, seperti parts dan customers. Halaman `CashierScreen` menerima daftar dan callback dari App, tanpa state global. Panel sidebar menerima daftar aktif dan id terpilih.

**Tech Stack:** React 19, TypeScript, Vite, Tailwind v4, lucide-react. Tanpa dependensi baru.

**Spec:** `docs/superpowers/specs/2026-12-12-manajemen-kasir-design.md`

## Global Constraints

- Tanpa backend dan tanpa autentikasi. Semua state lokal, persistensi lewat localStorage.
- Token warna: navy `#16324F`, navy terang `#245477` / `#1E4063`, `#AEC9ED` dan `#D2E4FF` untuk teks di atas navy, oranye `#F59A23`, hijau `#12623A` di atas `#DDF3E6`, merah `#9E1B16` di atas `#FDE8E7`, abu `#526171`, border `#AAB7C4`, latar `#F5F7FA`. Kelas `tnum` untuk kode dan angka.
- Tinggi minimum kontrol 48px.
- Teks antarmuka berbahasa Indonesia, tanpa tanda pisah em.
- Menu Kasir hanya untuk peran manajer. Peran workstation dan kasir bertugas tetap dua hal terpisah.
- `Transaction` tidak berubah. Tidak menambah `cashierCode` atau field lain.
- Jangan commit. Pemilik repo yang memutuskan kapan commit.
- Belum ada test runner. Verifikasi memakai `npm run lint`, `npm run build`, dan daftar cek manual.

## Review Focus

1. Kasir nonaktif yang jadi kasir bertugas karena data localStorage lama: aplikasi harus jatuh ke kasir aktif pertama, bukan menampilkan nama kosong.
2. Kode kasir duplikat dengan beda huruf besar-kecil (`ksr-03` vs `KSR-03`): harus ditolak.
3. Peran berganti ke kasir saat halaman Kasir terbuka: aplikasi pindah ke POS dan menu Kasir hilang.
4. Semua kasir nonaktif: transaksi tidak boleh memakai nama kosong.
5. Form ditutup lalu dibuka lagi: nilai lama tidak boleh tertinggal di field.

---

### Task 1: Tipe data kasir dan data awal

**Files:**
- Modify: `src/types/retail.ts:3` (`NavSection`) dan bagian setelah `Customer`
- Modify: `src/data/initialData.ts` (ekspor baru di akhir file)

**Interfaces:**
- Produces: `Cashier { id: string; code: string; name: string; role: UserRole; isActive: boolean }`
- Produces: `CashierInput { name: string; code: string; role: UserRole }`
- Produces: `NavSection` bertambah `'kasir'`
- Produces: `INITIAL_CASHIERS: Cashier[]`

- [ ] **Step 1: Tambah tipe**

`NavSection` jadi `'pos' | 'inventaris' | 'riwayat' | 'ringkasan' | 'kasir'`. Tambahkan `Cashier` dan `CashierInput` setelah `Customer`.

- [ ] **Step 2: Tambah data awal**

Di `initialData.ts`, ekspor `INITIAL_CASHIERS` berisi tepat tiga entri:
- `{ id: 'cashier-01', code: 'KSR-01', name: 'Dimas Pratama', role: 'kasir', isActive: true }`
- `{ id: 'cashier-02', code: 'MGR-01', name: 'Andi Kusuma', role: 'manajer', isActive: true }`
- `{ id: 'cashier-03', code: 'KSR-02', name: 'Sinta Maharani', role: 'kasir', isActive: true }`

- [ ] **Step 3: Verifikasi**

Run: `npm run lint`
Expected: tanpa error.

---

### Task 2: State kasir di `App.tsx`

**Files:**
- Modify: `src/App.tsx:34-90` (kunci storage, state, efek persistensi)

**Interfaces:**
- Produces: state `cashiers`, `activeCashierId`
- Produces: `handleAddCashier(input: CashierInput): void`
- Produces: `handleUpdateCashier(id: string, input: CashierInput): void`
- Produces: `handleToggleCashier(id: string): void`
- Produces: `handleSelectCashier(id: string): void`
- Produces: `activeCashier: Cashier` (kasir yang dipakai transaksi)

- [ ] **Step 1: Storage dan state**

Tambahkan `cashiers: 'veloce_cashiers_v1'` dan `activeCashier: 'veloce_active_cashier_v1'` ke `STORAGE_KEYS`. State `cashiers` memakai `readStorage(..., INITIAL_CASHIERS)`, `activeCashierId` memakai `readStorage(..., 'cashier-01')`. Tambahkan dua `useEffect` persistensi dengan pola yang sama seperti `role`.

- [ ] **Step 2: Resolusi kasir aktif**

`activeCashier` dihitung sebagai: kasir dengan id terpilih yang `isActive`; kalau tidak ada, kasir aktif pertama; kalau tetap tidak ada, entri `INITIAL_CASHIERS[0]`. Tambahkan `useEffect` yang menyelaraskan `activeCashierId` ke `activeCashier.id` bila berbeda, supaya nilai tersimpan tidak menunjuk kasir nonaktif.

- [ ] **Step 3: Handler tambah dan ubah**

`handleAddCashier` membuat id `cashier-${Date.now()}` dan menambahkan entri baru dengan `isActive: true`. Kode disimpan uppercase. `handleUpdateCashier` mengganti nama, kode, dan peran, tapi tidak menyentuh `isActive` dan `id`.

- [ ] **Step 4: Handler nonaktif**

`handleToggleCashier` mengabaikan permintaan jika kasir itu kasir bertugas dan statusnya akan menjadi nonaktif, atau jika itu satu-satunya kasir aktif yang akan dinonaktifkan. Selain itu, balik `isActive`.

- [ ] **Step 5: Verifikasi**

Run: `npm run lint`
Expected: tanpa error. Belum ada UI yang memakai state ini.

---

### Task 3: Panel kasir bertugas

**Files:**
- Create: `src/components/ActiveCashierPanel.tsx`

**Interfaces:**
- Produces: `ActiveCashierPanelProps { cashiers: Cashier[]; activeCashier: Cashier; onSelectCashier: (id: string) => void }`
- Produces: `export function ActiveCashierPanel(props: ActiveCashierPanelProps)`

- [ ] **Step 1: Panel**

Blok berlatar `#0E2338` dengan border atas `#245477`, berisi label kecil `Kasir Bertugas`, nama tebal, baris kedua `{code} · {role === 'kasir' ? 'Kasir' : 'Manajer'}`, dan tombol **Ganti** bergaya outline navy terang. Semua teks terang di atas navy.

- [ ] **Step 2: Modal pilih kasir**

State `open`. Modal memakai pola dialog yang sama dengan modal lain: overlay `bg-[#001D37]/50`, kartu putih `max-w-[420px]` radius 14px, tombol tutup 48px. Isi: daftar `cashiers.filter(c => c.isActive)` sebagai tombol baris; baris yang sedang bertugas diberi tanda centang dan latar `#EDF4FF`; klik baris memanggil `onSelectCashier(id)` lalu menutup modal. Kasir nonaktif tidak dirender.

- [ ] **Step 3: Verifikasi**

Run: `npm run lint`
Expected: tanpa error.

---

### Task 4: Sisipkan panel dan menu di `Sidebar`

**Files:**
- Modify: `src/components/Sidebar.tsx:10-50` (props, NAV_ITEMS), `:105` (blok peran)

**Interfaces:**
- Consumes: `ActiveCashierPanel`, `Cashier`
- Produces: props baru `cashiers: Cashier[]`, `activeCashier: Cashier`, `onSelectCashier: (id: string) => void`

- [ ] **Step 1: Item navigasi baru**

Tambahkan `{ id: 'kasir', label: 'Manajemen Kasir', icon: Users }` (impor `Users` dari lucide-react) setelah `ringkasan`. Saat merender, saring dengan `NAV_ITEMS.filter((item) => item.id !== 'kasir' || role === 'manajer')`.

- [ ] **Step 2: Sisipkan panel**

Render `<ActiveCashierPanel ... />` tepat di atas blok `Peran Aktif Workstation`, di dalam pembungkus `border-t border-[#245477]`. Panel punya border atasnya sendiri, jadi beri jarak lewat `px-4 py-4` pada panel.

- [ ] **Step 3: Verifikasi**

Run: `npm run lint`
Expected: tanpa error.

---

### Task 5: Halaman Manajemen Kasir

**Files:**
- Create: `src/components/CashierScreen.tsx`

**Interfaces:**
- Consumes: `Cashier`, `CashierInput`, `UserRole`
- Produces: `CashierScreenProps { cashiers: Cashier[]; activeCashierId: string; onAddCashier: (input: CashierInput) => void; onUpdateCashier: (id: string, input: CashierInput) => void; onToggleCashier: (id: string) => void }`
- Produces: `nextCashierCode(cashiers: Cashier[]): string`

- [ ] **Step 1: Kerangka layar**

Pembungkus `p-4 lg:p-6 space-y-5` mengikuti layar lain. Header memuat judul `Manajemen Kasir`, subjudul jumlah kasir, dan tombol oranye **Tambah Kasir** di kanan.

- [ ] **Step 2: Ringkasan dan pencarian**

Tiga kartu kecil sejajar (`grid grid-cols-3 gap-3`): Total Kasir, Aktif, Manajer. Angka besar `tnum`. Di bawahnya input pencarian `Cari nama atau kode kasir` yang memfilter berdasarkan nama atau kode, case-insensitive.

- [ ] **Step 3: Tabel**

Tabel putih dengan border `#AAB7C4`, kepala tabel latar `#F5F7FA`. Kolom: Kode (`tnum`), Nama, Peran, Status, Aksi. Status memakai badge hijau `Aktif` / abu `Nonaktif`. Baris kasir yang sedang bertugas diberi label kecil `Sedang bertugas` di kolom nama. Aksi: tombol **Edit**, dan tombol **Nonaktifkan** atau **Aktifkan** (min 48px, style outline). Tombol Nonaktifkan `disabled` bila kasir sedang bertugas atau bila itu satu-satunya kasir aktif, dengan teks bantuan di bawah tabel yang menjelaskan alasannya.

- [ ] **Step 4: Kode otomatis**

`nextCashierCode` mengambil angka terbesar dari kode berawalan `KSR-`, menambah satu, lalu memformat `KSR-${String(n).padStart(2, '0')}`. Kalau belum ada, mulai dari `KSR-01`.

- [ ] **Step 5: Verifikasi**

Run: `npm run lint`
Expected: tanpa error.

---

### Task 6: Form tambah/edit dan konfirmasi nonaktif

**Files:**
- Modify: `src/components/CashierScreen.tsx`

**Interfaces:**
- Consumes: `nextCashierCode`, `CashierInput`
- Produces: `validateCashierInput(input: CashierInput, cashiers: Cashier[], editingId?: string): Partial<Record<'name' | 'code', string>>`

- [ ] **Step 1: Validasi**

`validateCashierInput` mengembalikan objek galat: `name` bila setelah trim kurang dari 3 karakter; `code` bila kosong, tidak cocok `/^[A-Z0-9-]{2,10}$/i`, atau sudah dipakai kasir lain (bandingkan uppercase, kecualikan `editingId`). Objek kosong berarti valid.

- [ ] **Step 2: Modal form**

Modal dengan field Nama, Kode (huruf besar otomatis), dan Peran (`select` berisi Kasir dan Manajer). Tombol **Simpan** disabled selama ada galat. Galat tampil sebagai teks kecil merah di bawah field terkait, dan field yang salah diberi border `#9E1B16`.

- [ ] **Step 3: Mode tambah dan edit**

State `editing: Cashier | null`. Saat dibuka untuk tambah, field diisi `nextCashierCode(cashiers)` dan peran `kasir`. Saat edit, field diisi data kasir. Modal di-unmount saat ditutup sehingga nilai lama tidak tertinggal. Simpan memanggil `onAddCashier` atau `onUpdateCashier`, lalu menutup modal.

- [ ] **Step 4: Konfirmasi nonaktif**

State `confirmTarget: Cashier | null`. Dialog kecil berisi nama kasir dan pertanyaan `Nonaktifkan kasir ini? Kasir nonaktif tidak bisa dipilih sebagai kasir bertugas.` dengan tombol Batal dan **Ya, Nonaktifkan** (merah). Konfirmasi memanggil `onToggleCashier(id)`.

- [ ] **Step 5: Verifikasi**

Run: `npm run lint` lalu `npm run build`
Expected: keduanya sukses.

---

### Task 7: Sambungkan halaman dan pencatatan transaksi

**Files:**
- Modify: `src/App.tsx:43-48` (`NAV_TITLES`), `:455-505` (rute), `:332` (nama kasir transaksi)

**Interfaces:**
- Consumes: `CashierScreen`, `activeCashier`

- [ ] **Step 1: Judul halaman**

Tambahkan `kasir: 'Manajemen Kasir'` ke `NAV_TITLES`.

- [ ] **Step 2: Rute**

Render `{activeNav === 'kasir' && (<CashierScreen cashiers={cashiers} activeCashierId={activeCashier.id} onAddCashier={handleAddCashier} onUpdateCashier={handleUpdateCashier} onToggleCashier={handleToggleCashier} />)}`. Sambungkan juga `cashiers`, `activeCashier`, dan `onSelectCashier` ke `<Sidebar>`.

- [ ] **Step 3: Penjaga peran**

Ganti `onChangeRole={setRole}` dengan handler yang memanggil `setRole(next)` dan, bila `next === 'kasir'` sementara `activeNav === 'kasir'`, memanggil `setActiveNav('pos')`.

- [ ] **Step 4: Nama kasir pada transaksi**

Di `handleConfirmPayment`, ganti `cashierName: role === 'manajer' ? 'Andi Kusuma (Manajer)' : 'Dimas Pratama'` dengan `cashierName: activeCashier.name`.

- [ ] **Step 5: Verifikasi**

Run: `npm run lint` lalu `npm run build`
Expected: keduanya sukses.

---

### Task 8: Pemeriksaan manual

**Files:** tidak ada perubahan.

- [ ] **Step 1: Jalankan aplikasi**

Run: `npm run dev`, buka `http://localhost:3000`.

- [ ] **Step 2: Daftar cek**

1. Mode kasir: menu Manajemen Kasir tidak muncul di sidebar.
2. Mode manajer: menu muncul; halaman menampilkan tiga kasir dan ringkasan yang cocok.
3. Tambah kasir dengan kode `KSR-03`: tersimpan, muncul di tabel, dan muncul di daftar pilihan kasir bertugas.
4. Tambah dengan kode `ksr-03`: ditolak dengan pesan galat di bawah field kode.
5. Nama 2 karakter: tombol Simpan tetap mati dan galat nama tampil.
6. Edit nama kasir: berubah di tabel dan di panel sidebar bila itu kasir bertugas.
7. Nonaktifkan kasir yang sedang bertugas: tombol mati dengan penjelasan.
8. Pilih Sinta sebagai kasir bertugas, aktifkan transaksi baru, selesaikan: struk menampilkan Sinta Maharani.
9. Ganti kasir bertugas ke Dimas, lalu nonaktifkan Sinta: dia hilang dari daftar pilihan.
10. Mode kasir lalu kembali ke manajer: halaman Kasir tetap bisa dibuka, data masih ada setelah reload.

- [ ] **Step 3: Laporkan hasil**

Catat langkah yang gagal beserta kondisinya. Jangan menyatakan lulus untuk langkah yang belum dijalankan.
