# Cafe Haju — Katalog Menu

Website katalog responsif berbasis HTML, CSS, dan JavaScript tanpa backend. Data menu dibaca dari Google Sheets yang dipublikasikan sebagai CSV. Pesanan disiapkan sebagai teks di WhatsApp; membuka WhatsApp tidak berarti pesanan telah terkirim atau dikonfirmasi.

## Konfigurasi

1. Pada Google Sheets, publikasikan sheet **Database Menu** sebagai CSV.
2. Tempel URL CSV publik tersebut pada `menuCsvUrl` di [js/config.js](./js/config.js). Jangan menyalin daftar menu ke source code; spreadsheet tetap menjadi sumber data.
3. Pertahankan header dan urutan kolom spreadsheet sesuai brief: `ID Menu`, `Nama Menu`, `Kategori`, `Deskripsi & Vibe`, `Harga Jual`, `Tag Kalcer`, `Status`, `Gambar`. Kolom gambar perlu berisi URL gambar HTTP/HTTPS yang dapat diakses publik.
4. Nomor WhatsApp Cafe Haju saat ini dikonfigurasi di `js/config.js` sebagai `6282318776424`.
5. Area pembayaran saat ini adalah ilustrasi **QRIS CONTOH — BUKAN UNTUK PEMBAYARAN**, bukan QR code aktif. Sebelum menerima transaksi, pemilik harus menggantinya dengan informasi QRIS resmi dan mengubah label serta petunjuknya agar sesuai.

## Menjalankan lokal

Sajikan folder ini melalui web server statis (contohnya XAMPP/Apache), lalu buka alamat lokalnya di browser. Modul JavaScript dan `fetch()` CSV tidak berjalan sebagaimana mestinya jika `index.html` dibuka langsung sebagai `file://`.

Untuk mencoba tanpa XAMPP jika PHP tersedia:

```powershell
php -S 127.0.0.1:8000
```

Kemudian buka `http://127.0.0.1:8000`.

## Deploy ke GitHub Pages

Unggah file project ke repository GitHub, lalu pilih **Settings → Pages** dan deploy dari branch/folder yang berisi `index.html`. Path CSS dan JavaScript bersifat relatif sehingga dapat dilayani sebagai situs statis. Pastikan sheet CSV dan URL gambar dapat diakses publik serta kebijakan CORS sumber mengizinkan pembacaan dari website.

Perubahan pada sheet mengikuti jeda publikasi Google Sheets. Tombol **Muat Ulang Menu** mengambil data CSV terbaru yang sudah tersedia; tidak menjamin perubahan langsung muncul.
