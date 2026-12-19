# Veloce Retail Utility

Sistem kasir (POS) dan manajemen inventaris untuk toko onderdil sepeda. Aplikasi ini berjalan sepenuhnya di browser: stok berkurang otomatis setiap transaksi, data tersimpan di `localStorage`, dan akses dibagi dua peran: **Kasir** dan **Manajer**.

> Dokumen ini adalah sumber acuan utama proyek: fitur, peran, cara menjalankan, struktur folder, dan batasannya.

## Fitur

### Kasir POS
- Pilih onderdil dari kartu produk, cari berdasarkan nama/SKU/barcode, atau scan barcode dengan kamera (mode kamera `@zxing/browser` plus input kode manual).
- Keranjang dengan pelanggan (nama, nomor HP, catatan sepeda), jumlah item, dan catatan per item.
- **Jasa pasang** cepat (toggle atau nominal bebas).
- **Diskon** dalam mode nominal (`Rp`) atau persen (`%`), dengan preset 5%, 10%, dan 20%.
- **Event promo** buatan manajer dapat dipilih kasir dan digabung dengan diskon manual.
- **PPN** opsional di modal pembayaran: toggle on/off dan tarif yang bisa diubah (bawaan 11%).
- **Metode pembayaran**:
  - **Tunai** — validasi nominal cukup, hitung kembalian.
  - **QRIS** — panel simulasi dengan kode referensi dan hitung mundur 5 menit; kode bisa dibuat ulang saat kedaluwarsa.
  - **Debit / EDC** — panel simulasi terminal dengan proses verifikasi.
  - **Transfer Bank** — panel simulasi transfer dengan verifikasi referensi.
- Struk transaksi (slide-out) berisi rincian item, subtotal, jasa pasang, diskon, PPN, total, metode, dan referensi pembayaran.
- Stok berkurang otomatis saat transaksi selesai. Toast peringatan muncul saat stok menipis atau habis.

### Inventaris Stok
- Daftar onderdil dengan status stok: **Aman**, **Menipis**, **Habis**.
- Filter status dan kategori (Drivetrain, Pengereman, Ban & Velg, Kokpit & Sadel, Aksesoris) serta pencarian.
- Penyesuaian stok masuk/keluar dengan alasan; setiap perubahan tercatat di log penyesuaian.
- Manajer dapat menambah dan mengubah data onderdil (SKU, barcode, harga, stok minimum, pemasok, lokasi rak, dan lainnya).

### Riwayat Transaksi
- Cari berdasarkan nomor invoice, nama pelanggan, kasir, atau nama onderdil.
- Filter berdasarkan metode pembayaran dan status (**Selesai** / **Void**).
- Buka kembali struk transaksi lama.

### Ringkasan Shift
- KPI omzet bersih, transaksi selesai, transaksi void, dan laba.
- Grafik tren omzet harian dan kategori terlaris (Recharts).
- Tabel perbandingan performa per kasir (khusus manajer).
- Ekspor laporan **CSV** dan **PDF** (semua transaksi atau hanya yang selesai). Mode manajer menyertakan data modal dan margin.
- Tombol **Reset Data Shift** untuk mengembalikan data ke contoh awal.

### Manajemen Kasir (khusus manajer)
- Tambah, ubah, dan nonaktifkan kasir.
- Pilih kasir yang bertugas; transaksi berikutnya mencatat nama kasir tersebut.

### Event Promo (khusus manajer)
- Buat, ubah, aktifkan/nonaktifkan event promo dengan tipe diskon persen atau nominal serta rentang tanggal berlaku.

### Pembatalan (Void) Transaksi
- Manajer dapat mem-void transaksi selesai dengan alasan. Stok item dikembalikan otomatis dan status transaksi berubah menjadi **Void**.

## Peran dan Isolasi Data

Peran diganti lewat panel di sidebar (tanpa login, ini aplikasi demo).

| Bagian | Kasir | Manajer |
| --- | --- | --- |
| Kasir POS, Inventaris, Riwayat, Ringkasan Shift | Ya | Ya |
| Harga modal, margin, dan data pemasok | Tidak (disembunyikan dari layar) | Ya |
| Tambah/ubah onderdil, penyesuaian stok* | Ya* | Ya |
| Void transaksi | Tidak | Ya |
| Ekspor laporan dengan data modal | Tidak | Ya |
| Manajemen Kasir dan Event Promo | Tidak (menu tidak tampil) | Ya |
| Tabel performa per kasir | Tidak | Ya |

\*Kasir dapat menyesuaikan stok, tetapi tidak melihat harga modal dan data pemasok.

## Teknologi

- **React 19** + **TypeScript**, dibangun dengan **Vite**
- **Tailwind CSS v4**
- **Recharts** untuk grafik
- **jsPDF** + **jspdf-autotable** untuk ekspor PDF
- **@zxing/browser** untuk scan barcode lewat kamera
- **lucide-react** untuk ikon
- **motion** untuk animasi

Tidak ada backend. Semua data disimpan di `localStorage` browser.

## Menjalankan Lokal

Prasyarat: **Node.js** (disarankan versi 20 atau lebih baru) dan npm.

```bash
npm install
npm run dev
```

Aplikasi berjalan di `http://localhost:3000`.

Perintah lain:

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Jalankan server pengembangan di port 3000 |
| `npm run build` | Buat build produksi ke folder `dist/` |
| `npm run preview` | Pratinjau build produksi |
| `npm run lint` | Pemeriksaan tipe dengan `tsc --noEmit` |
| `npm run clean` | Hapus `dist/` |

### Variabel Lingkungan

Aplikasi ini tidak membutuhkan API key atau backend untuk berjalan. File `.env.example` hanya template; `.env*` selain `.env.example` diabaikan oleh Git.

## Penyimpanan Data

Data disimpan di `localStorage` dengan kunci berikut:

| Kunci | Isi |
| --- | --- |
| `veloce_parts_v1` | Daftar onderdil |
| `veloce_customers_v1` | Daftar pelanggan |
| `veloce_transactions_v1` | Riwayat transaksi |
| `veloce_stock_logs_v1` | Log penyesuaian stok |
| `veloce_role_v1` | Peran aktif (`kasir` / `manajer`) |
| `veloce_cashiers_v1` | Daftar kasir |
| `veloce_active_cashier_v1` | Kasir yang sedang bertugas |
| `veloce_promo_events_v1` | Event promo |

Jika kunci belum ada, aplikasi memuat data contoh dari `src/data/initialData.ts`. Data hanya berlaku di browser dan perangkat yang sama.

## Struktur Proyek

```text
.
├── index.html                  # Halaman masuk aplikasi
├── metadata.json               # Nama dan deskripsi aplikasi
├── package.json
├── vite.config.ts
├── docs/superpowers/           # Spesifikasi dan rencana desain fitur
│   ├── specs/
│   └── plans/
└── src/
    ├── main.tsx                # Titik masuk React
    ├── App.tsx                 # State global, penyimpanan, alur transaksi
    ├── index.css
    ├── types/retail.ts         # Tipe data domain (onderdil, transaksi, kasir, promo)
    ├── data/initialData.ts     # Data contoh awal
    ├── hooks/useCountdown.ts   # Hitung mundur (timer QRIS)
    ├── utils/                  # Format rupiah/tanggal, ekspor CSV/PDF
    └── components/
        ├── PosScreen.tsx           # Layar kasir dan keranjang
        ├── BarcodeScannerModal.tsx # Scan barcode kamera
        ├── PaymentModal.tsx        # Modal pembayaran (Tunai, QRIS, Debit, Transfer, PPN)
        ├── payment/                # Panel QRIS, Debit/EDC, Transfer
        ├── ReceiptDrawer.tsx       # Struk dan void transaksi
        ├── InventoryScreen.tsx     # Manajemen stok dan onderdil
        ├── HistoryScreen.tsx       # Riwayat transaksi
        ├── ShiftSummaryScreen.tsx  # Ringkasan shift dan ekspor
        ├── ShiftCharts.tsx         # Grafik omzet dan kategori
        ├── CashierPerformanceTable.tsx
        ├── CashierScreen.tsx       # Manajemen kasir
        ├── PromoEventScreen.tsx    # Event promo
        ├── ActiveCashierPanel.tsx  # Panel kasir bertugas
        ├── Sidebar.tsx             # Navigasi, peran, header mobile
        ├── StockToastContainer.tsx # Toast peringatan stok
        ├── StatusBadge.tsx
        └── PartIllustration.tsx    # Ilustrasi onderdil
```

## Batasan

- **Aplikasi demo tanpa backend**: tidak ada autentikasi, sesi kasir, atau sinkronisasi antar perangkat.
- **Pembayaran non-tunai adalah simulasi**: tidak terhubung ke payment gateway. Kode QRIS berupa pola placeholder, bukan kode QR yang bisa dibayar.
- **Data lokal**: menghapus data browser akan menghapus data transaksi dan stok. Gunakan ekspor CSV/PDF untuk arsip.
- **Scan barcode** membutuhkan izin kamera browser dan konteks aman (`localhost` atau HTTPS).
- Peran kasir/manajer hanya memisahkan tampilan dan aksi di sisi klien, bukan kontrol keamanan.

## Dokumentasi Desain

Spesifikasi dan rencana implementasi fitur tersimpan di `docs/superpowers/`:

- `2026-12-12-detail-metode-pembayaran-design.md`
- `2026-12-12-diskon-pajak-design.md`
- `2026-12-12-event-promo-design.md`
- `2026-12-12-manajemen-kasir-design.md`
- `2026-12-12-ringkasan-per-kasir-design.md`
