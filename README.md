# PENS Photobooth

Photobooth self-service PENS JOSS berbasis React, Vite, Tailwind CSS, dan Canvas. Foto diproses di browser; tidak ada upload atau penyimpanan foto di server.

## Menjalankan aplikasi

```bash
npm install
npm run dev
```

Kamera hanya dapat digunakan pada `localhost` atau koneksi HTTPS. Izinkan akses kamera di Chrome atau Edge. Buat hasil production dengan `npm run build`.

## Alur aplikasi

1. Pilih jumlah pose, layout, frame, filter, dan mode hasil **Normal/Cermin**.
2. Izinkan kamera. Countdown berjalan otomatis untuk setiap pose.
3. Tinjau hasil dan ulangi pose tertentu bila perlu.
4. Unduh photo strip JPEG langsung ke perangkat.

Shortcut: `Space`/`Enter` untuk melanjutkan, `Esc` untuk mengakhiri sesi, `R` untuk foto ulang dari layar hasil, dan `F` untuk layar penuh. Sesi yang tidak aktif akan direset otomatis setelah 60 detik.

Pratinjau kamera selalu tampil seperti cermin. Pilihan **Normal** menyimpan foto dengan arah asli agar tulisan terbaca; **Cermin** membalik foto secara horizontal seperti hasil selfie. Frame dan teks photo strip tetap normal.

## Konfigurasi

Nama event, akun Instagram, hashtag, tanggal, lokasi, dan timer berada di `src/config/booth.js`. Layout, koordinat slot, nama frame, dan pemetaan artwork per rasio berada di `src/config/frames.js`; aset template ada di `public/frames/`. Frame 2 memiliki slot oval; Frame 3 memakai album lanskap dengan ring binder; Frame 4 memakai area foto persegi panjang. Pratinjau setup tiap frame memakai foto contoh dari `public/frames/` dan mempertahankan resolusi asli komposit agar tetap tajam saat diperbesar; hasil akhir tetap memakai foto kamera. Tidak ada QR share karena aplikasi ini belum terhubung ke layanan upload; hal ini menjaga privasi dan memastikan download tetap bisa digunakan offline.

## Operasional

- Jalankan dari Chrome/Edge di perangkat booth dan berikan izin kamera.
- Pastikan laptop tersambung daya, mode tidur dimatikan, dan pencahayaan menghadap pengunjung.
- Uji alur foto dan download di perangkat booth sebelum acara.
