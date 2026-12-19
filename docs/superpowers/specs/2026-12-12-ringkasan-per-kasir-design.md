# Ringkasan Shift per Kasir — Desain

Tanggal: 12 Desember 2026
Status: menunggu persetujuan

## Kenapa

Layar Ringkasan Shift menghitung semua transaksi sebagai satu angka gabungan. Begitu kasir bisa lebih dari satu orang, manajer tidak bisa melihat siapa yang menjual apa. Tujuan perubahan: satu tabel pembanding performa per kasir di layar yang sudah ada, tanpa mengubah KPI, grafik, atau laporan ekspor.

Bukan tujuan: filter per kasir, shift dengan jam mulai dan selesai, atau rekap per hari.

## Batasan data yang perlu disadari

`Transaction` menyimpan `cashierName` berupa teks, bukan id kasir. Jadi pengelompokan dilakukan berdasarkan nama. Data contoh memakai "Dimas Pratama" yang cocok dengan kasir KSR-01. Kalau ada transaksi dengan nama yang tidak ada di daftar kasir, barisnya tetap ditampilkan sebagai nama bebas supaya angka tidak hilang diam-diam.

Shift di aplikasi ini tidak punya jam mulai dan selesai. Semua angka memakai seluruh transaksi yang tersimpan, sama seperti bagian lain di layar ini.

## Isi tabel

Kolom: Kasir (nama, dan kode kalau namanya cocok dengan data kasir), Selesai (jumlah transaksi), Omzet, Rata-rata (omzet dibagi transaksi selesai), Void.

Aturan hitung:
- Omzet, jumlah selesai, dan rata-rata hanya dari transaksi berstatus `Selesai`. Rata-rata bernilai Rp 0 kalau belum ada transaksi selesai.
- Void menghitung transaksi berstatus `Void` dengan nama yang sama.
- Baris berisi semua kasir aktif ditambah nama dari transaksi yang tidak cocok dengan kasir mana pun. Kasir aktif yang belum bertransaksi tetap muncul dengan angka nol.

Urutan baris dari omzet terbesar ke terkecil, nama alfabetis bila omzet sama. Baris dengan omzet terbesar dan lebih dari nol diberi label kecil `Omzet tertinggi`. Kaki tabel berisi baris Total untuk keempat angka, dengan rata-rata total dihitung dari omzet total dibagi jumlah transaksi selesai.

Tabel hanya dirender untuk peran manajer, sesuai pola isolasi data yang sudah ada. Kasir yang membuka layar ini tidak melihat bagian tersebut sama sekali, bukan sekadar disembunyikan.

## Tampilan

Bagian baru ditempatkan tepat di bawah empat kartu KPI dan di atas grafik. Kepala bagian memakai pola yang sudah dipakai panel lain di layar ini: latar navy `#16324F`, judul putih, plus keterangan kecil jumlah kasir.

Nama kasir ditebal, kode dan peran sebagai teks kecil abu. Angka memakai `tnum` dan rata kanan. Badge `Omzet tertinggi` memakai gaya badge yang sudah ada (latar `#E3EFFF`, teks navy). Baris Total memakai latar `#F5F7FA` dan teks tebal.

Di layar sempit, tabel bisa digeser horizontal seperti tabel onderdil terlaris. Tidak ada grafik baru.

## Berkas

- `src/components/CashierPerformanceTable.tsx` — komponen tabel dan fungsi `buildCashierPerformance(cashiers, transactions)` yang menghasilkan baris siap render plus total.
- `src/components/ShiftSummaryScreen.tsx` — memanggil fungsi itu, merender bagian baru di posisi yang disepakati, hanya untuk manajer.
- `src/App.tsx` — meneruskan `cashiers` ke `ShiftSummaryScreen`.

## Yang tidak berubah

KPI, grafik Recharts, rekap metode bayar, peringatan stok, onderdil terlaris, ekspor CSV/PDF, dan perhitungan laporan yang sudah ada. Tidak ada dependensi baru, tidak ada perubahan pada `Transaction`.
