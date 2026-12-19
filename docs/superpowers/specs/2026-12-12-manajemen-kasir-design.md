# Manajemen Kasir — Desain

Tanggal: 12 Desember 2026
Status: menunggu persetujuan

## Kenapa

Sistem hanya mengenal satu nama kasir. `cashierName` pada transaksi diisi langsung dari peran workstation (`Andi Kusuma (Manajer)` atau `Dimas Pratama`), jadi menambah orang baru tidak mungkin tanpa mengubah kode. Tujuan perubahan: kasir menjadi data yang bisa dikelola, dan transaksi mencatat siapa yang benar-benar bertugas.

Bukan tujuan: autentikasi, login, atau PIN kasir. Ini tetap aplikasi demo tanpa backend.

## Model data

Kasir baru jadi entitas sendiri:

```ts
export interface Cashier {
  id: string;
  code: string;       // KSR-01
  name: string;
  role: UserRole;     // 'kasir' | 'manajer'
  isActive: boolean;
}
```

Data awal berisi tiga orang: `KSR-01 Dimas Pratama` (kasir), `MGR-01 Andi Kusuma` (manajer), `KSR-02 Sinta Maharani` (kasir). Ketiganya aktif, dan Dimas jadi kasir bertugas pertama supaya cocok dengan transaksi contoh yang sudah ada.

`NavSection` bertambah `'kasir'`. Data kasir dan kasir bertugas disimpan di localStorage dengan kunci `veloce_cashiers_v1` dan `veloce_active_cashier_v1`, mengikuti pola data lain.

## Halaman Kasir

Menu baru **Manajemen Kasir** di sidebar, hanya tampil saat peran workstation manajer. Kalau peran berganti ke kasir saat halaman ini terbuka, aplikasi pindah ke POS.

Isi halaman: tiga ringkasan kecil (jumlah kasir, aktif, manajer), kolom pencarian nama atau kode, lalu tabel berisi Kode, Nama, Peran, Status, dan Aksi. Aksi per baris: Edit dan tombol Aktifkan/Nonaktifkan.

Tombol **Tambah Kasir** membuka modal form berisi Nama, Kode, dan Peran. Kode diusulkan otomatis (KSR-03, KSR-04, dan seterusnya) tapi bisa diubah. Validasi: nama minimal 3 karakter, kode wajib huruf/angka/tanda hubung dan unik tanpa peduli huruf besar-kecil, semua field wajib. Pesan galat muncul di bawah field, bukan alert.

Tidak ada hapus permanen. Menonaktifkan kasir memakai dialog konfirmasi. Dua penolakan: kasir yang sedang bertugas tidak bisa dinonaktifkan (pesan: ganti kasir bertugas dulu), dan kasir aktif terakhir tidak bisa dinonaktifkan.

## Kasir bertugas

Panel baru di sidebar, tepat di atas pemilih peran: nama kasir bertugas, kode dan perannya, plus tombol **Ganti**. Tombol itu membuka modal berisi daftar kasir aktif; memilih satu langsung mengganti tanpa reload. Panel ini ikut tampil di drawer mobile karena memakai isi sidebar yang sama.

Kasir nonaktif tidak muncul di daftar pilihan. Kalau kasir bertugas yang tersimpan di localStorage sudah nonaktif atau hilang, aplikasi jatuh ke kasir aktif pertama.

## Pencatatan transaksi

`handleConfirmPayment` mengisi `cashierName` dari nama kasir bertugas, bukan dari peran workstation. Peran workstation tetap terpisah dan hanya mengatur akses data (harga modal, laba, menu Kasir), sesuai pilihan yang disepakati. Kode kasir tidak ikut masuk ke transaksi; kode hanya tampil di halaman Kasir dan di panel sidebar, sehingga struk, riwayat, dan ekspor tidak berubah bentuk.

## Berkas

- `src/types/retail.ts` — `Cashier`, `NavSection` bertambah `'kasir'`
- `src/data/initialData.ts` — `INITIAL_CASHIERS`
- `src/components/CashierScreen.tsx` — halaman, modal form, dialog konfirmasi
- `src/components/ActiveCashierPanel.tsx` — panel sidebar dan modal pilih kasir
- `src/components/Sidebar.tsx` — item nav bersyarat, menyisipkan panel
- `src/App.tsx` — state, localStorage, rute halaman, pencatatan nama kasir

## Yang tidak berubah

Alur pembayaran dan panel metode yang baru selesai. Struk, riwayat, ringkasan shift, dan ekspor CSV/PDF. Pemilih peran workstation tetap ada dan tetap berfungsi seperti sekarang. Tidak ada dependensi baru.

## Keputusan saya sendiri

Kode kasir sengaja tidak masuk ke `Transaction` agar struk dan laporan tidak perlu diubah; konsekuensinya kode hanya terlihat di dua tempat tadi.
