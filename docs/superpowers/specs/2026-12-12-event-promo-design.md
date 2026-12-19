# Event Promo — Desain

Tanggal: 12 Desember 2026
Status: menunggu persetujuan (revisi: event bisa digabung diskon manual)

## Kenapa

Diskon sekarang hanya bisa diketik manual. Promo toko yang berulang, misalnya "Promo Gowes Sehat 15%", harus dihitung kasir sendiri dan tidak tercatat sebagai promo. Perubahan ini menambah daftar event promo yang dikelola manajer, bisa dipilih kasir, dan bisa digabung dengan diskon manual.

## Model data

```ts
export type PromoDiscountType = 'persen' | 'nominal';

export interface PromoEvent {
  id: string;
  name: string;
  discountType: PromoDiscountType;
  discountValue: number;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  isActive: boolean;
}
```

Disimpan di localStorage dengan kunci `veloce_promo_events_v1`, mengikuti pola data lain. Tidak ada backend.

Event dianggap berlaku hari ini bila `isActive` benar dan tanggal hari ini berada di antara `startDate` dan `endDate`, inklusif. Perbandingan memakai string ISO sehingga tidak perlu parsing tanggal.

## Halaman manajer

Menu baru **Event Promo** di sidebar, hanya untuk manajer, dengan ikon tag. Isinya:

- Ringkasan kecil: jumlah event yang berlaku hari ini dan jumlah event nonaktif.
- Tabel: nama event, nilai diskon, periode, status (`Berlaku hari ini`, `Akan datang`, `Berakhir`, `Nonaktif`), dan tombol ubah serta tombol aktif/nonaktif.
- Tombol `Buat Event` membuka modal berisi nama, pilihan `Persen` atau `Nominal`, nilai, tanggal mulai, dan tanggal selesai.
- Tidak ada hapus permanen, sama seperti kasir. Event lama dimatikan saja agar riwayat transaksi tetap bisa menyebut namanya.

Validasi formulir: nama minimal 3 karakter, nilai lebih dari 0, persen maksimal 100, tanggal selesai tidak lebih awal dari tanggal mulai. Pesan kesalahan muncul di bawah isian yang salah, bukan sebagai alert.

## Di layar kasir

Baris Diskon sekarang punya dua bagian yang bisa dipakai bersamaan:

1. **Event promo**: dropdown berisi `Tanpa event promo` dan event yang berlaku hari ini, ditulis `Nama · 15%` atau `Nama · Rp 25.000`. Bila tidak ada event berlaku, dropdown diganti keterangan `Tidak ada event promo yang berlaku hari ini`.
2. **Diskon manual**: tampilan sekarang, mode `Rp`/`%` dengan preset 5/10/20%.

### Cara menjumlahkan

Keduanya dihitung dari dasar yang sama, `subtotal + jasa pasang`, lalu dijumlahkan:

- Event persen: `round(dasar × nilai / 100)`. Event nominal: `min(nilai, dasar)`.
- Manual persen: `round(dasar × nilai / 100)`. Manual nominal: `min(nilai, dasar)`.
- `totalDiskon = min(dasar, diskonEvent + diskonManual)`.

Tidak ada pengalian berlapis, jadi 15% event ditambah 10% manual berarti 25% dari dasar, bukan 26,5%. Bila jumlahnya melebihi dasar, potongan berhenti di dasar dan muncul catatan kecil `Diskon dibatasi sampai subtotal + jasa`.

Ringkasan menampilkan dua baris terpisah saat keduanya dipakai: `Promo {nama event}` dan `Diskon`. Dengan begitu kasir dan pelanggan tahu asal setiap potongan.

Bila manajer mematikan event atau tanggalnya lewat saat event masih terpilih, bagian event otomatis menjadi 0 dan dropdown kembali ke `Tanpa event promo`. Diskon manual tetap berlaku.

## Yang disimpan ke transaksi

`Transaction` bertambah dua field opsional:

- `promoEventName?: string`
- `promoEventDiscount?: number`

`diskon` tetap berisi total potongan (event + manual), jadi laporan dan ekspor yang ada tidak berubah. Struk menampilkan `Promo {nama}` sebesar `promoEventDiscount`, lalu `Diskon` sebesar sisanya, hanya bila nilainya lebih dari 0.

Setelah pembayaran selesai, event terpilih dikosongkan dan angka manual kembali 0.

## Berkas

- `src/types/retail.ts` — `PromoEvent`, `PromoEventInput`, `PromoDiscountType`, `NavSection` bertambah `promo`, dua field promo di `Transaction`.
- `src/data/initialData.ts` — tiga event contoh dengan tanggal relatif terhadap hari ini.
- `src/App.tsx` — state event, perhitungan gabungan, handler, rute, penyimpanan.
- `src/components/Sidebar.tsx` — menu Event Promo khusus manajer.
- `src/components/PromoEventScreen.tsx` — halaman daftar dan formulir.
- `src/components/PosScreen.tsx` — dropdown event dan baris ringkasan.
- `src/components/ReceiptDrawer.tsx` — baris promo terpisah dari diskon.

## Yang tidak berubah

Diskon manual, PPN, pembayaran, kasir, stok, ringkasan, dan ekspor. Tidak ada dependensi baru. Event tidak mengubah harga satuan item di keranjang, hanya potongan di akhir.
