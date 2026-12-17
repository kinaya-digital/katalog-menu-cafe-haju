# Project Brief — Website Katalog & Pemesanan Cafe Haju

## 1. Ringkasan Proyek

Buat website katalog menu digital untuk **Cafe Haju**, sebuah cafe dengan suasana nongkrong malam, mengusung karakter material **kayu dan batu coral**. Website harus terasa hangat, nyaman, sedikit rustic, dan tetap modern.

Website bukan hanya katalog. Pengunjung harus dapat memilih menu, menentukan jumlah setiap item, melihat keranjang beserta total harga, lalu mengirim pesanan melalui WhatsApp.

**Tujuan utama:**
1. Menampilkan seluruh menu Cafe Haju beserta foto, harga, deskripsi, kategori, dan label.
2. Memudahkan pengunjung mencari dan memfilter menu.
3. Memungkinkan pengunjung memesan beberapa menu sekaligus dengan kuantitas berbeda.
4. Mengarahkan pesanan ke WhatsApp Cafe Haju dengan ringkasan pesanan yang rapi.
5. Menampilkan informasi pembayaran QRIS sebagai contoh/placeholder, serta instruksi mengirim bukti pembayaran.

## 2. Informasi Bisnis

- Nama: **Cafe Haju**
- Konsep: cafe untuk nongkrong malam.
- Nuansa interior: kayu dan batu coral.
- Karakter visual: hangat, earthy, rustic, cozy, modern.
- WhatsApp pemesanan: **+62 823-1877-6424**
- Format nomor untuk URL WhatsApp: **6282318776424**

Jangan mengarang alamat, jam operasional, akun media sosial, fasilitas, atau kebijakan cafe. Jika informasi tersebut belum tersedia, jangan tampilkan atau gunakan placeholder yang jelas dan mudah diganti.

## 3. Sumber Data Menu — Google Sheets CSV (Live)

Gunakan Google Sheets sebagai **sumber data utama** agar pemilik cafe dapat mengubah nama menu, deskripsi, harga, status, tag, dan gambar tanpa mengedit kode website.

Spreadsheet:
- File sumber: `menu cafe haju`
- Sheet: `Database Menu`
- Jumlah data awal: 20 menu
- Website mengambil data dari URL CSV hasil **Publish to web** Google Sheets.

### 3.1 Struktur kolom spreadsheet

Pertahankan nama dan urutan kolom berikut:

1. `ID Menu`
2. `Nama Menu`
3. `Kategori`
4. `Deskripsi & Vibe`
5. `Harga Jual`
6. `Tag Kalcer`
7. `Status`
8. `Gambar`

Kolom `Gambar` sekarang berisi **URL gambar sebagai teks/link**, bukan lagi mengandalkan Google Drive smart chip atau hyperlink tersembunyi. Website harus membaca nilai URL dari kolom tersebut secara langsung.

Aturan:
- Jangan hardcode daftar menu ke dalam HTML atau JavaScript.
- Jangan menggunakan lagi daftar Google Drive File ID lama sebagai sumber gambar.
- Jangan mengandalkan nama file gambar lokal.
- Jangan mengubah isi data dari spreadsheet secara otomatis selain normalisasi teknis yang diperlukan (misalnya parsing harga menjadi angka).
- Spreadsheet adalah sumber kebenaran untuk isi katalog. Jika ada perubahan data di spreadsheet, website harus menampilkan data terbaru saat data berhasil dimuat ulang.

### 3.2 Konfigurasi URL CSV

Buat file konfigurasi terpisah:

`js/config.js`

Di dalamnya sediakan satu konstanta untuk URL CSV yang dipublikasikan dari sheet `Database Menu`, misalnya:

```js
export const CONFIG = {
  menuCsvUrl: "PASTE_PUBLISHED_CSV_URL_DI_SINI",
  whatsappNumber: "6282318776424"
};
```

Jangan mengarang URL CSV. Pemilik project akan menempelkan URL hasil Publish to web Google Sheets ke konfigurasi tersebut satu kali.

Gunakan URL publikasi CSV yang sama secara konsisten. Jangan membuat URL baru setiap kali data menu diedit. Jika pemilik menerbitkan ulang sebagai publikasi baru dan URL berubah, cukup ubah satu nilai `menuCsvUrl` di `js/config.js`.

### 3.3 Cara mengambil dan memperbarui data

- Saat halaman dibuka, JavaScript mengambil CSV dari `CONFIG.menuCsvUrl` menggunakan `fetch()`.
- Parsing CSV harus benar, termasuk menangani koma di dalam deskripsi, tanda kutip, dan baris baru yang mungkin terdapat dalam sel. Jangan memakai `split(",")` sederhana.
- Gunakan parser CSV ringan yang stabil atau implementasikan parser CSV yang menangani quoted fields dengan benar. Hindari dependency besar.
- Lakukan parsing dan validasi setiap baris sebelum dirender.
- Kolom `Harga Jual` harus dinormalisasi menjadi angka Rupiah.
- Kolom `Gambar` harus dipakai sebagai URL gambar sesuai nilai terbaru dari spreadsheet.
- Tambahkan tombol **Muat Ulang Menu** agar pengunjung/pemilik dapat meminta data terbaru tanpa harus menutup halaman.
- Untuk mengurangi kemungkinan cache browser, gunakan opsi `cache: "no-store"` saat fetch. Boleh tambahkan query parameter timestamp untuk cache-busting jika diperlukan, tanpa mengubah URL dasar yang disimpan di konfigurasi.
- Berikan indikator loading, pesan error, dan tombol coba lagi jika CSV gagal dimuat.
- Jangan mengosongkan katalog jika fetch gagal. Jika memungkinkan, simpan salinan data terakhir yang berhasil dimuat di `localStorage` sebagai fallback dan beri keterangan bahwa data yang tampil mungkin belum terbaru.
- Jangan menyatakan pembaruan pasti instan. Google Sheets Publish to web dapat memerlukan jeda sebelum perubahan tersedia pada CSV. Tombol muat ulang hanya meminta data terbaru yang sudah tersedia dari sumber publikasi.

### 3.4 Validasi data CSV

Validasi kolom wajib:
- `ID Menu`
- `Nama Menu`
- `Kategori`
- `Harga Jual`
- `Status`

Kolom deskripsi, tag, dan gambar boleh kosong. Jika gambar kosong atau gagal dimuat, tampilkan fallback visual yang rapi. Jangan mengambil gambar acak.

Nilai status yang dikenali:
- `Tersedia`
- `Stok Terbatas`
- `Habis`

Nilai tag yang dikenali:
- `Best Seller`
- `Viral`
- `Signature`
- `New`
- `Healthy`

Jika ada status/tag baru yang tidak dikenal, jangan membuat aplikasi crash. Tampilkan teks nilai dari spreadsheet dengan gaya netral dan jangan menerapkan perilaku stok yang tidak jelas.

### 3.5 Data awal dan referensi

Spreadsheet saat ini berisi 20 menu. Gunakan isi Google Sheets terbaru sebagai acuan final, bukan menyalin ulang daftar menu lama dari brief. Jangan mengunci jumlah menu menjadi 20; katalog harus otomatis mengikuti jumlah baris valid yang tersedia di CSV.

## 4. Teknologi dan Batasan

Gunakan solusi sederhana, gratis, dan mudah dirawat:
- HTML5
- CSS3
- Vanilla JavaScript (ES6+)
- Tidak perlu framework jika tidak ada alasan kuat.
- Tidak perlu backend, database server, login, atau sistem admin.
- Harus dapat di-host di GitHub Pages.
- Mobile-first dan responsif untuk ponsel, tablet, dan desktop.
- Hindari dependency eksternal yang tidak diperlukan.
- Gunakan `Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })` untuk format harga.

Ikuti struktur project yang sudah ada jika folder project telah disiapkan. Jika belum ada, gunakan struktur:

```text
cafe-haju/
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── config.js
│   ├── csv-parser.js
│   └── main.js
└── assets/
    ├── images/
    └── qris/
        └── qris-sample.png
```

Jangan menimpa file yang sudah ada tanpa memeriksanya terlebih dahulu.

## 5. Arah Desain UI/UX

### 5.1 Konsep visual

Buat identitas visual yang terinspirasi dari cafe malam dengan material kayu dan batu coral.

Palet warna yang disarankan:
- Dark wood: `#241A16` — latar utama gelap.
- Espresso brown: `#3A2922` — panel dan kartu gelap.
- Warm brown: `#76543D` — aksen utama.
- Stone grey: `#77736D` — elemen batu coral/abu.
- Warm sand: `#C8B69F` — teks sekunder atau permukaan terang.
- Cream: `#F2E9DC` — teks utama pada latar gelap.
- Muted gold: `#C69A5B` — aksen kecil, harga, atau highlight.

Gunakan warna secara konsisten. Pastikan kontras teks memadai dan jangan membuat seluruh halaman terlalu gelap atau melelahkan dibaca.

Gaya visual:
- Tekstur kayu/batu digunakan secara halus, bukan sebagai ornamen berlebihan.
- Sudut kartu dan tombol konsisten.
- Foto makanan menjadi fokus utama kartu menu.
- Tipografi jelas dan punya karakter; gunakan font system atau Google Fonts dengan fallback yang baik.
- Hindari tampilan template generik.
- Gunakan animasi ringan dan singkat; jangan mengorbankan performa.

### 5.2 Struktur halaman

Buat satu halaman katalog yang memiliki bagian berikut:

1. **Header / Navbar**
   - Logo atau wordmark “CAFE HAJU”.
   - Navigasi ke Menu, Tentang, dan Kontak jika bagian tersebut tersedia.
   - Ikon/tombol keranjang dengan badge jumlah item.
   - Pada mobile, header ringkas dan mudah digunakan.

2. **Hero section**
   - Nama Cafe Haju dan kalimat singkat yang mencerminkan suasana nongkrong malam.
   - CTA utama “Lihat Menu”.
   - CTA sekunder “Pesan Sekarang” atau “Lihat Keranjang”.
   - Gunakan visual yang sesuai dengan tema kayu, batu, dan suasana malam. Jangan membuat klaim alamat/jam buka yang belum diberikan.

3. **Highlight / menu pilihan**
   - Sorot beberapa item bertag `Best Seller`.
   - Tampilkan foto, nama, harga, dan CTA untuk melihat detail atau menambah ke keranjang.

4. **Menu katalog**
   - Search bar.
   - Filter kategori.
   - Filter tag.
   - Filter status/ketersediaan.
   - Sorting sederhana.
   - Grid kartu menu yang responsif.

5. **Tentang Cafe Haju**
   - Deskripsi singkat berdasarkan informasi yang tersedia: cafe untuk nongkrong malam dengan nuansa kayu dan batu coral.
   - Jangan menambahkan cerita atau klaim bisnis yang tidak diberikan.

6. **Informasi pemesanan dan pembayaran**
   - Jelaskan alur pesan melalui WhatsApp.
   - Tampilkan informasi QRIS sample dengan label yang sangat jelas bahwa gambar tersebut hanya contoh dan bukan QRIS pembayaran aktif.

7. **Footer**
   - Nama Cafe Haju.
   - Tombol WhatsApp.
   - Tahun dapat dibuat dinamis menggunakan JavaScript.
   - Jangan menampilkan alamat atau akun sosial yang belum tersedia.

## 6. Fitur Katalog Menu

### 6.1 Kartu menu

Setiap kartu menu minimal menampilkan:
- Foto menu.
- Nama menu.
- Harga.
- Kategori.
- Deskripsi singkat.
- Tag/label.
- Status ketersediaan.
- Tombol “Detail”.
- Tombol “Tambah” atau kontrol kuantitas.

Kartu harus punya tinggi dan tata letak konsisten. Foto menggunakan `object-fit: cover`, rasio konsisten, dan lazy loading.

### 6.2 Label menu

Tampilkan label dari kolom `Tag Kalcer`:
- `Best Seller`: tampilkan ikon bintang dan teks “Best Seller”.
- `Viral`
- `Signature`
- `New`
- `Healthy`

Jangan menampilkan semua label sebagai bintang. Gunakan bintang khusus untuk `Best Seller`, sementara tag lain menggunakan badge berbeda.

### 6.3 Status stok

Gunakan status persis dari spreadsheet:
- `Tersedia`: tombol tambah aktif.
- `Stok Terbatas`: tampilkan badge/peringatan “Stok Terbatas”; tetap boleh dipesan, tetapi tampilkan informasi bahwa stok dapat berubah dan pesanan akan dikonfirmasi cafe.
- `Habis`: tombol tambah dinonaktifkan dan item tidak dapat dimasukkan ke keranjang.

Jangan mengarang jumlah stok. Status `Stok Terbatas` bukan berarti jumlah stok tertentu.

### 6.4 Filter dan pencarian

Sediakan:
- Filter kategori: Semua, Signature Coffee, Non-Coffee & Matcha, Artisan Pastry, Rice Bowl & Savory, Sharing Platter.
- Filter tag: Semua, Best Seller, Viral, Signature, New, Healthy.
- Filter ketersediaan: Semua, Tersedia, Stok Terbatas, Habis.
- Search berdasarkan nama menu dan deskripsi.
- Sorting: Default, Harga Terendah, Harga Tertinggi, Nama A–Z.

Filter dapat dikombinasikan. Sediakan tombol “Reset Filter”. Tampilkan jumlah hasil dan empty state jika tidak ada menu yang cocok.

## 7. Detail Menu

Saat pengunjung menekan tombol “Detail” atau foto/kartu, buka modal atau drawer detail menu.

Detail minimal:
- Foto ukuran lebih besar.
- Nama menu.
- Harga.
- Kategori.
- Deskripsi lengkap dari spreadsheet.
- Tag.
- Status stok.
- Kontrol jumlah (minus, angka, plus).
- Tombol “Tambah ke Keranjang”.

Ketentuan:
- Pengunjung dapat menambahkan kuantitas lebih dari satu.
- Kuantitas minimum 1 saat akan ditambahkan.
- Item `Habis` tidak dapat ditambahkan.
- Tombol minus tidak boleh menghasilkan angka di bawah 1.
- Modal/drawer dapat ditutup dengan tombol close dan tombol Escape.
- Pada mobile, detail nyaman digunakan dengan satu tangan.

## 8. Keranjang dan Perhitungan Pesanan

Ini fitur inti. Buat keranjang yang benar-benar berfungsi, bukan sekadar tampilan.

### 8.1 Menambahkan item
- Pengunjung dapat menambahkan menu dari kartu maupun modal detail.
- Setiap item bisa dipesan lebih dari satu.
- Jika item yang sama ditambahkan lagi, gabungkan kuantitasnya, jangan membuat baris duplikat.
- Item `Habis` tidak bisa ditambahkan.
- Item `Stok Terbatas` boleh ditambahkan dengan peringatan bahwa ketersediaan akhir dikonfirmasi oleh cafe.

### 8.2 Isi keranjang
Tampilkan:
- Nama menu.
- Harga satuan.
- Kontrol kuantitas minus/plus.
- Subtotal per item.
- Tombol hapus item.
- Total jumlah item.
- Total harga keseluruhan.

Rumus:
- Subtotal item = harga satuan × kuantitas.
- Total pesanan = jumlah seluruh subtotal item.

Format seluruh nilai sebagai Rupiah tanpa desimal.

### 8.3 Interaksi keranjang
- Keranjang dapat dibuka melalui tombol navbar.
- Pada desktop boleh menggunakan side drawer; pada mobile gunakan bottom sheet/full-screen drawer yang nyaman.
- Badge navbar menampilkan total unit item, bukan hanya jumlah jenis menu.
- Pengunjung dapat mengubah kuantitas atau menghapus item.
- Jika kuantitas menjadi 0 melalui aksi hapus/kurangi, hapus item dari keranjang atau minta konfirmasi secara konsisten.
- Tampilkan empty state dan CTA kembali memilih menu.
- Simpan keranjang menggunakan `localStorage` agar tidak hilang ketika halaman direfresh.
- Saat halaman dimuat dan data CSV terbaru berhasil diambil, validasi ulang item keranjang terhadap data menu terbaru. Hapus item yang tidak dikenal dan nonaktifkan item yang sekarang berstatus `Habis`; beri tahu pengunjung jika keranjang berubah. Jika harga berubah di spreadsheet, gunakan harga terbaru saat menghitung total.
- Jangan menganggap harga atau stok dari keranjang lama selalu terbaru. Gunakan data menu aktif saat menghitung total.

### 8.4 Informasi pelanggan sebelum checkout
Sebelum mengirim pesanan, sediakan form ringkas:
- Nama pemesan (wajib).
- Tipe pesanan: Makan di tempat / Takeaway (wajib dipilih).
- Nomor meja (opsional, relevan jika makan di tempat).
- Catatan pesanan (opsional), misalnya permintaan khusus.

Validasi:
- Nama tidak boleh kosong.
- Jika memilih makan di tempat, nomor meja boleh diisi tetapi jangan diwajibkan karena sistem meja belum diketahui.
- Jangan menambahkan field yang tidak diperlukan.

## 9. Checkout ke WhatsApp

Saat pengunjung menekan “Pesan via WhatsApp”:
1. Validasi keranjang tidak kosong.
2. Validasi nama dan tipe pesanan.
3. Buat pesan WhatsApp yang sudah terisi otomatis.
4. Buka WhatsApp dengan URL `https://wa.me/6282318776424?text=...`.
5. Encode pesan menggunakan `encodeURIComponent`.
6. Jangan mengosongkan keranjang sebelum pengunjung berhasil melanjutkan proses di WhatsApp. Karena browser tidak dapat memastikan pesan benar-benar terkirim, tampilkan instruksi bahwa pesanan baru diproses setelah dikonfirmasi oleh Cafe Haju.

Format pesan yang disarankan:

```text
Halo Cafe Haju, saya ingin memesan:

Nama: [Nama Pemesan]
Tipe Pesanan: [Makan di tempat / Takeaway]
Nomor Meja: [Nomor Meja jika ada]

DETAIL PESANAN
1. [Nama Menu]
   [Qty] x Rp[Harga Satuan] = Rp[Subtotal]

2. [Nama Menu]
   [Qty] x Rp[Harga Satuan] = Rp[Subtotal]

Total Item: [Total Unit]
TOTAL PEMBAYARAN: Rp[Total]

Catatan: [Catatan jika ada]

Mohon konfirmasi ketersediaan menu dan pesanan saya.
Terima kasih.
```

Pastikan:
- Nama, kuantitas, harga, subtotal, dan total berasal dari state keranjang yang sedang aktif.
- Format harga mudah dibaca.
- Pesan tidak berisi item yang sudah dihapus.
- Pesan tidak menyatakan pembayaran telah dilakukan jika belum.
- Jangan mengklaim pesanan otomatis masuk ke sistem kasir. WhatsApp hanya membuka chat dengan teks yang telah disiapkan.

## 10. Pembayaran QRIS (Sample)

Sediakan bagian pembayaran atau panel informasi pembayaran setelah ringkasan pesanan.

Kebutuhan:
- Area gambar QRIS.
- Label besar dan jelas: **“QRIS CONTOH — BUKAN UNTUK PEMBAYARAN”**.
- Gunakan file placeholder `assets/qris/qris-sample.png`.
- Jika file belum tersedia, buat placeholder visual bertuliskan “QRIS SAMPLE” dan jangan membuat QR code palsu yang tampak valid.
- Tambahkan instruksi contoh: setelah cafe mengonfirmasi total dan pesanan, pelanggan dapat melakukan pembayaran melalui QRIS resmi Cafe Haju.
- Sediakan informasi bahwa bukti pembayaran dapat dikirim melalui chat WhatsApp Cafe Haju.

**Batasan teknis bukti pembayaran:**
Website statis tidak dapat otomatis melampirkan file gambar ke pesan WhatsApp melalui link `wa.me`. Jika menyediakan input upload bukti pembayaran, tampilkan preview file di website dan berikan instruksi kepada pelanggan untuk melampirkannya secara manual di chat WhatsApp. Jangan mengklaim file sudah terkirim ke WhatsApp.
- Batasi jenis file ke JPG, PNG, atau WEBP.
- Batasi ukuran file secara wajar (misalnya maksimal 5 MB).
- Sediakan tombol hapus/ganti file.
- Jangan mengunggah file ke server karena tidak ada backend.
- Jelaskan bahwa upload di halaman hanya preview lokal; pelanggan tetap harus mengirim file secara manual di WhatsApp.

Jangan membuat QRIS pembayaran aktif atau menggunakan identitas merchant rekaan. QRIS asli harus diganti oleh pemilik cafe sebelum website dipakai untuk transaksi nyata.

## 11. Aksesibilitas, Responsivitas, dan Performa

- Mobile-first; target utama penggunaan melalui smartphone.
- Semua tombol memiliki ukuran tap yang nyaman.
- Navigasi dan modal dapat dioperasikan dengan keyboard.
- Gunakan semantic HTML dan label input yang jelas.
- Berikan focus state yang terlihat.
- Perhatikan kontras teks.
- Gunakan `loading="lazy"` pada gambar menu di luar viewport.
- Tetapkan dimensi/aspect ratio gambar agar layout tidak bergeser.
- Gunakan fallback jika gambar Drive gagal dimuat.
- Hindari animasi berat, video autoplay, dan library besar.
- Tampilkan feedback saat item ditambahkan, dihapus, atau jumlah diubah.
- Hindari `alert()` untuk interaksi utama; gunakan toast atau inline feedback.

## 12. Keamanan dan Keandalan

- Jangan menaruh secret, token, atau API key di JavaScript frontend.
- Jangan memasukkan HTML dari data spreadsheet menggunakan `innerHTML` tanpa sanitasi. Gunakan `textContent` atau sanitasi yang tepat.
- Validasi data sebelum dirender.
- Validasi kuantitas sebagai integer positif.
- Harga harus berupa angka.
- Tangani gambar yang gagal dimuat.
- Tangani data `localStorage` yang rusak dengan fallback keranjang kosong.
- Semua link eksternal harus aman dan jelas.
- Jangan membuat klaim pembayaran berhasil atau pesanan diterima hanya karena WhatsApp terbuka.

## 13. Rekomendasi Struktur Data JavaScript

Setelah CSV diparsing, normalisasikan setiap baris menjadi objek internal seperti berikut:

```js
{
  id: "MN-01",             // dari kolom ID Menu
  name: "Dirty Matcha Latte",
  category: "Non-Coffee & Matcha",
  description: "Deskripsi sesuai spreadsheet",
  price: 36000,            // angka hasil parsing Harga Jual
  tag: "Viral",
  status: "Tersedia",
  imageUrl: "https://alamat-gambar-dari-kolom-Gambar"
}
```

Objek di atas hanya contoh struktur, bukan data yang boleh di-hardcode. Semua nilai harus berasal dari baris CSV yang sedang dimuat. Gunakan nama properti internal yang konsisten agar fitur katalog dan keranjang tidak bergantung langsung pada nama header spreadsheet.

## 14. Kriteria Penerimaan / QA Checklist

### Data dan gambar
- [ ] Website mengambil data dari URL CSV yang dikonfigurasi di `js/config.js`.
- [ ] Tidak ada daftar menu atau URL gambar yang di-hardcode sebagai sumber utama.
- [ ] Jumlah kartu mengikuti jumlah baris valid di CSV, tidak dikunci menjadi 20.
- [ ] Nama, kategori, deskripsi, harga, tag, status, dan URL gambar sesuai spreadsheet.
- [ ] Kolom `Gambar` dibaca sebagai URL gambar langsung.
- [ ] Foto berhasil dimuat atau menampilkan fallback yang layak.
- [ ] Tombol Muat Ulang Menu mengambil data CSV terbaru yang tersedia.
- [ ] Loading, error, retry, dan fallback data terakhir berjalan dengan benar.
- [ ] Parser CSV menangani koma dan tanda kutip di dalam sel.

### Katalog
- [ ] Search nama dan deskripsi bekerja.
- [ ] Filter kategori bekerja.
- [ ] Filter tag bekerja.
- [ ] Filter status bekerja.
- [ ] Kombinasi filter bekerja.
- [ ] Sorting harga dan nama bekerja.
- [ ] Reset filter bekerja.
- [ ] Empty state tampil saat tidak ada hasil.
- [ ] Best Seller memiliki ikon bintang.
- [ ] Tag lainnya memiliki badge yang sesuai.

### Stok dan detail
- [ ] Item Tersedia dapat ditambahkan.
- [ ] Item Stok Terbatas dapat ditambahkan dengan peringatan.
- [ ] Item Habis tidak dapat ditambahkan.
- [ ] Detail menu menampilkan informasi yang benar.
- [ ] Kuantitas tidak bisa kurang dari 1 pada kontrol detail.
- [ ] Modal/drawer dapat ditutup dengan benar.

### Keranjang dan harga
- [ ] Item dapat ditambahkan lebih dari satu.
- [ ] Penambahan item yang sama menggabungkan kuantitas.
- [ ] Kuantitas dapat ditambah dan dikurangi.
- [ ] Item dapat dihapus.
- [ ] Subtotal setiap item benar.
- [ ] Total keseluruhan benar.
- [ ] Badge keranjang menunjukkan total unit.
- [ ] Keranjang bertahan setelah refresh.
- [ ] Perubahan status menu menjadi Habis ditangani saat keranjang dimuat.

### Checkout dan pembayaran
- [ ] Nama pemesan wajib diisi.
- [ ] Tipe pesanan wajib dipilih.
- [ ] Catatan dan nomor meja opsional.
- [ ] WhatsApp terbuka ke nomor **6282318776424**.
- [ ] Pesan WhatsApp memuat item, kuantitas, harga, subtotal, dan total yang benar.
- [ ] Pesan tidak menyatakan pembayaran sudah dilakukan.
- [ ] QRIS diberi label sample/nonaktif dengan jelas.
- [ ] Preview bukti pembayaran, jika dibuat, menjelaskan bahwa file harus dikirim manual melalui WhatsApp.
- [ ] Keranjang tidak dihapus hanya karena link WhatsApp dibuka.

### Tampilan dan performa
- [ ] Tampilan nyaman pada lebar 360 px, 390 px, 768 px, dan desktop.
- [ ] Tidak ada horizontal overflow.
- [ ] Tombol dan kontrol nyaman disentuh di mobile.
- [ ] Gambar lazy-load dan memiliki fallback.
- [ ] Tidak ada error JavaScript di console.
- [ ] Website dapat dijalankan secara statis dan siap di-deploy ke GitHub Pages.

## 15. Urutan Pengerjaan yang Disarankan

Kerjakan bertahap agar mudah diuji:

1. Periksa isi folder project dan file yang sudah tersedia. Jangan menimpa pekerjaan yang sudah ada tanpa alasan.
2. Siapkan konfigurasi URL CSV publikasi Google Sheets di `js/config.js`; jangan mengarang URL.
3. Implementasikan fetch CSV, parser, validasi data, loading/error state, retry, dan tombol Muat Ulang Menu.
4. Buat kerangka HTML dan sistem desain CSS.
5. Buat katalog, kartu menu, detail, search, filter, dan sorting berdasarkan data CSV.
6. Implementasikan keranjang, kuantitas, subtotal, total, dan localStorage.
7. Implementasikan form checkout dan pembentukan pesan WhatsApp.
8. Implementasikan panel QRIS sample dan instruksi bukti pembayaran.
9. Uji URL gambar dari kolom `Gambar` dan fallback-nya.
10. Uji seluruh kriteria penerimaan pada mobile dan desktop.
11. Rapikan kode dan dokumentasikan cara mengganti URL CSV, data menu/gambar melalui spreadsheet, nomor WhatsApp, dan QRIS resmi.

## 16. Output yang Diminta dari Copilot

Setelah implementasi:
- Website berfungsi secara lokal.
- Seluruh file HTML, CSS, dan JavaScript tersusun rapi.
- Data menu dimuat dari Google Sheets CSV dan terpisah dari logic tampilan.
- Semua fitur inti berfungsi.
- Tidak ada backend atau biaya layanan tambahan.
- Sertakan ringkasan file yang dibuat/diubah.
- Sertakan cara menjalankan dan deploy ke GitHub Pages.
- Sertakan daftar hal yang masih perlu dikonfigurasi pemilik cafe, terutama URL CSV publikasi, QRIS resmi, serta memastikan URL gambar dapat diakses publik.

**Prioritas utama:** katalog yang cepat, menarik, mudah digunakan di smartphone, akurat mengikuti spreadsheet, dan alur pemesanan WhatsApp yang benar-benar berfungsi.
