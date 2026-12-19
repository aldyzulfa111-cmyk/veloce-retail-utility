# Diskon Persen & Pajak PPN — Desain

Tanggal: 12 Desember 2026
Status: menunggu persetujuan

## Kenapa

Diskon sudah ada, tapi hanya isian nominal Rp tanpa preset dan tanpa batas yang jelas di layar. Pajak belum ada sama sekali: tidak di keranjang, tidak di modal pembayaran, tidak di struk, tidak di laporan. Perubahan ini membuat diskon bisa diisi dalam persen dan menambahkan PPN yang bisa dinyalakan saat pembayaran, lalu dibawa ke struk, riwayat, ringkasan, dan ekspor.

## Urutan hitung

Satu urutan tetap untuk semua tempat:

1. `subtotal` = jumlah harga jual kali jumlah item (sudah ada).
2. `dasar = subtotal + jasaPasang`.
3. `diskon` dihitung dari `dasar`. Mode nominal memakai angka Rp apa adanya, mode persen memakai `round(dasar × persen / 100)`. Nilai akhir dibatasi maksimal `dasar`.
4. `sebelumPajak = dasar - diskon`.
5. `pajak = PPN aktif ? round(sebelumPajak × tarif / 100) : 0`, tarif bawaan 11 dan bisa diubah antara 0 sampai 100.
6. `total = sebelumPajak + pajak`.

Diskon dan pajak memakai dasar yang sama, sesuai keputusan. Semua pembulatan memakai `Math.round` ke rupiah penuh.

## Di mana kontrolnya

**Diskon** tetap di footer keranjang. Tambah dua tombol kecil `Rp` dan `%` di samping label, preset cepat 5%, 10%, dan 20% saat mode persen, dan batas nilai. Nilai yang dikirim ke transaksi tetap nominal rupiah, jadi laporan tidak perlu tahu mode input.

**PPN** tidak ada di keranjang, hanya di modal pembayaran, sesuai keputusan. Bentuknya satu baris di atas kotak Total Tagihan: toggle `PPN`, isian tarif kecil (`11` dan `%`), lalu rincian `Dasar`, `PPN (11%)`, dan `Total Tagihan`. Rinciannya hanya muncul saat toggle menyala.

Karena total di keranjang belum termasuk pajak, footer keranjang mendapat satu baris kecil: "PPN dihitung saat pembayaran". Tanpa baris ini, angka 440.000 di keranjang berubah jadi 488.400 di modal tanpa penjelasan.

Uang tunai dan nominal cepat mengikuti total setelah pajak. Saat toggle atau tarif berubah, isian uang diterima dikembalikan ke total terbaru supaya kasir tidak melihat "kurang bayar" yang membingungkan.

## Yang disimpan

`Transaction` bertambah dua field wajib: `taxRate: number` dan `taxAmount: number`. `total` tetap berarti uang yang dibayar konsumen, sekarang termasuk pajak. Tidak ada field mode diskon karena diskon sudah tersimpan sebagai nominal.

Empat transaksi contoh dihitung ulang dengan pajak ditambahkan, sesuai keputusan:

- `trx-1001`: 415.000 + 25.000 - 0 = 440.000, PPN 48.400, total 488.400, referensi QRIS dihitung ulang.
- `trx-1003`: 895.000 + 50.000 - 25.000 = 920.000, PPN 101.200, total 1.021.200.
- `trx-1004`: 385.000 + 0 - 0 = 385.000, PPN 42.350, total 427.350, nomor VA dihitung ulang.
- Transaksi contoh lain mengikuti rumus yang sama.

## Tampilan turunan

- **Struk dan detail riwayat**: baris `PPN 11%` di antara Diskon dan Total, hanya bila `taxAmount > 0`.
- **Ringkasan Shift**: omzet tetap berisi total termasuk pajak. Kartu omzet mendapat keterangan kecil `Termasuk PPN {total pajak transaksi selesai}`. Tidak ada kartu KPI baru.
- **Ekspor CSV**: kolom `Pajak (Rp)` setelah `Diskon (Rp)`.
- **Ekspor PDF**: baris PPN pada rincian penyesuaian tiap transaksi, dan total pajak pada ringkasan kepala laporan.
- **Performa per Kasir**: tidak berubah, omzetnya otomatis termasuk pajak.

## Keadaan saat transaksi selesai

Setelah pembayaran tersimpan, diskon kembali 0 dan PPN kembali mati, sama seperti keranjang dikosongkan. Tarif terakhir dipertahankan selama sesi supaya kasir tidak mengetik ulang. Tidak ada penyimpanan tarif ke localStorage.

## Berkas

- `src/types/retail.ts` — field pajak.
- `src/App.tsx` — state mode diskon, tarif, toggle, perhitungan, pengiriman ke modal, reset.
- `src/components/PosScreen.tsx` — kontrol mode diskon, preset, keterangan PPN, dasar hitung baru.
- `src/components/PaymentModal.tsx` — baris PPN, total setelah pajak, sinkronisasi uang tunai.
- `src/components/ReceiptDrawer.tsx` — baris PPN.
- `src/components/ShiftSummaryScreen.tsx` — keterangan pajak pada kartu omzet.
- `src/utils/exportTransactions.ts` — kolom dan baris pajak.
- `src/data/initialData.ts` — pajak dan total baru untuk data contoh.

## Yang tidak berubah

Jasa pasang, alur pembayaran non-tunai dan verifikasinya, manajemen kasir, stok, dan grafik. Tidak ada dependensi baru. Tidak menambah pengaturan pajak global di halaman terpisah.
