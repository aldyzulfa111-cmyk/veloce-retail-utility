# Detail Metode Pembayaran Non-Tunai — Desain

Tanggal: 12 Desember 2026
Status: menunggu persetujuan

## Kenapa

Modal pembayaran sekarang hanya punya dua cabang: Tunai, dan "sisanya". QRIS, Debit/EDC, dan Transfer berbagi satu kotak konfirmasi yang sama, bahkan teksnya menyebut terminal EDC untuk metode Transfer. Tujuan perubahan ini: tiap metode non-tunai punya panel detail sendiri yang benar-benar berbeda, dan referensi pembayarannya ikut tersimpan supaya bisa dilihat lagi di struk.

Bukan tujuan: integrasi payment gateway, backend, atau perubahan pada alur Tunai.

## Pendekatan yang dipertimbangkan

- **A. Panel info spesifik** — tiap metode dapat kartu detail, read-only. Murah, tapi secara tampilan ketiganya tetap terasa sama.
- **B. Simulasi interaktif** — tiap metode punya alur dan state sendiri. Dipilih.
- **C. Panel kaya satu aksi** — detail lengkap dengan satu aksi kecil, tanpa state status.

B dipilih karena perbedaan perilaku lebih terlihat saat dinilai dibanding perbedaan teks, dan semua state-nya lokal sehingga tetap tanpa backend.

## Perilaku tiap panel

Semua state hidup di dalam `PaymentModal`. Modal di-unmount saat ditutup, jadi tidak perlu reset manual.

Status bersama: `menunggu` → `memeriksa` → `terverifikasi`, ditambah `kedaluwarsa` untuk metode bertimer. Tombol **Selesai Transaksi** hanya aktif saat Tunai (nominal cukup) atau saat status `terverifikasi`.

### QRIS

- Kotak QR 168px berisi pola placeholder (tanpa pustaka QR, bukan kode yang bisa discan), plus label merchant.
- Kode referensi berformat `QRIS-<total>-<4 karakter acak>`, dibuat sekali saat panel pertama kali tampil.
- Hitung mundur 05:00. Habis waktu → status `kedaluwarsa`, tombol **Buat Ulang Kode** membuat referensi baru dan mengulang timer.
- **Cek Status Pembayaran**: spinner ±1,5 detik, lalu panel hijau "Pembayaran diterima" dengan jam terima.

### Debit / EDC

- Dua pilihan terminal: `EDC-01 · Kasir Utama`, `EDC-02 · Kasir Servis`.
- Input 4 digit terakhir kartu, hanya angka. Tampil sebagai `**** 4242` setelah terisi.
- **Verifikasi Kartu** aktif hanya jika terminal dipilih dan 4 digit terisi. Spinner ±1,5 detik, lalu status hijau `Kartu terverifikasi · ****4242`.
- Tanpa hitung mundur.

### Transfer Bank

- Empat bank: BCA, Mandiri, BRI, BNI. Nomor VA baru muncul setelah bank dipilih.
- Nomor VA dibentuk dari `8808` + kode bank 2 digit + total tagihan, dikelompokkan 4-4-4.
- **Salin Nomor VA** memakai clipboard, umpan balik "Tersalin" selama 2 detik.
- Hitung mundur 05:00 dengan perilaku kedaluwarsa yang sama seperti QRIS.
- **Cek Status Transfer**: spinner ±1,5 detik, lalu status hijau.

Keputusan saya sendiri: tidak ada bank terpilih di awal; label tombol tetap "Selesai Transaksi" di semua metode; timer direset saat metode ditinggal lalu dipilih lagi.

## Data

`Transaction` dapat satu field opsional `paymentReference?: string` berisi teks siap tampil, misal `BCA · VA 8808 4471 2039 0185`. `onConfirmPayment` di `PaymentModal` dan `handleConfirmPayment` di `App.tsx` mendapat parameter keempat `paymentReference?: string`.

Tiga transaksi non-tunai di `initialData.ts` diberi contoh referensi supaya struk lama ikut menampilkannya.

## Tampilan setelah transaksi

`ReceiptDrawer` menambah satu baris **Referensi** di bawah Metode Bayar, hanya jika field terisi. `HistoryScreen` membuka drawer yang sama lewat tombol Lihat Struk, jadi tidak ada layar baru. Laporan CSV/PDF tidak diubah.

## File

- `src/components/PaymentModal.tsx` — jadi orkestrator: pilih metode, status, tombol footer.
- `src/components/payment/QrisPanel.tsx`, `DebitPanel.tsx`, `TransferPanel.tsx` — isi tiap metode.
- `src/hooks/useCountdown.ts` — timer 5 menit dipakai QRIS dan Transfer.
- `src/types/retail.ts`, `src/App.tsx`, `src/data/initialData.ts`, `src/components/ReceiptDrawer.tsx` — perubahan kecil.

Tinggi panel mengikuti isi, jadi modal akan berubah ukuran saat metode diganti. Itu konsekuensi pilihan yang disepakati.

## Yang tidak berubah

Alur Tunai, kunci nominal, dan kembalian. Struk PDF/CSV. Filter dan ringkasan shift. Tidak ada dependensi baru.
