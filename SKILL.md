---
name: pens-joss-booth
description: Panduan lengkap merancang dan membangun website photobooth self-service untuk stand expo kampus dengan React, Vite, Tailwind CSS, HTML5 Canvas, dan getUserMedia (webcam laptop), termasuk alur pengguna, frame photo strip, filter, countdown, download, QR Code, dan deployment Vercel. Gunakan skill ini setiap kali pengguna menyebut photobooth, photo strip, foto booth, webcam, kamera laptop, frame foto, bingkai, countdown foto, QR download foto, atau stand/booth expo/event kampus, meskipun mereka tidak secara eksplisit meminta "skill" atau menyebut seluruh tech stack-nya. Also use when building any browser-based webcam capture + canvas compositing app for events.
---

# Expo Kampus Photobooth Builder

Skill ini adalah panduan tunggal untuk merancang, membangun, menguji, dan mengoperasikan website photobooth di stand expo kampus. Ikuti bagian berurutan saat membangun dari nol; lompat ke bagian relevan saat hanya menambah fitur.

## Daftar Isi
1. Konsep Proyek & Ide Utama
2. Konteks, Target Pengguna, dan Perangkat
3. Tech Stack & Dependensi
4. Alur Pengguna (User Flow)
5. Struktur Folder & Tanggung Jawab Komponen
6. Aturan Teknis Kamera & Canvas (WAJIB)
7. Spesifikasi Frame / Template
8. Filter Warna
9. Standar UI/UX Layar Laptop
10. Share: Download & QR Code
11. State Management & Mode Kiosk
12. Penanganan Error & Edge Case
13. Performa & Kompresi
14. Privasi & Etika
15. Deployment (Vercel) & Persiapan Hari-H
16. Roadmap Pengerjaan (MVP → Polish)
17. Ide Fitur Tambahan
18. Checklist Pengujian & Definition of Done
19. Batasan & Larangan

---

## 1. Konsep Proyek & Ide Utama

**Tujuan:** pengunjung stand berfoto sendiri (tanpa operator) dalam 1–2 menit, mendapat *photo strip* bermerek stand/kampus, lalu membawanya pulang lewat download atau scan QR. Hasilnya otomatis menjadi promosi organik karena dibagikan ke media sosial.

**Prinsip desain:**
- **Satu layar, satu keputusan.** Setiap layar hanya punya satu aksi utama yang besar.
- **Cepat sebelum cantik.** Alur selesai ≤ 2 menit; tidak ada login, tidak ada form.
- **Tahan kondisi expo.** Cahaya redup, sinyal lambat, banyak orang berlalu-lalang, pengguna berdiri jauh dari laptop.
- **Branding kuat.** Frame memuat nama event/stand, logo kampus, hashtag, dan tanggal agar foto jadi materi promosi.

**Ide konsep yang direkomendasikan:**
- Nama contoh: *"[Nama Stand] Photo Booth"* dengan tagline ajakan, mis. "Abadikan momenmu di Expo [Nama Kampus]!".
- Tema frame mengikuti identitas kampus/jurusan (warna, maskot, ikon), disediakan 3–4 pilihan.
- Hasil akhir berupa *photo strip* vertikal (3–4 pose) atau grid 2×2, dengan footer berisi logo, hashtag, dan tanggal.
- Ajakan di layar hasil: "Unggah & tag @akun_stand" untuk memperluas jangkauan.

## 2. Konteks, Target Pengguna, dan Perangkat

- **Pengguna:** pengunjung stand, semua level melek teknologi, sering datang berkelompok (2–5 orang), sering terburu-buru.
- **Perangkat utama:** laptop dengan webcam bawaan 720p/1080p, rasio 16:9 landscape; layar diputar menghadap pengunjung atau dipasang ke monitor eksternal.
- **Input:** mouse/trackpad, keyboard (`Space`/`Enter`), opsional *wireless clicker*. Layar sentuh tidak bisa diasumsikan.
- **Jaringan:** anggap lambat/putus-putus. Fitur inti (foto, hasil, download) harus berjalan **tanpa internet**; hanya QR/upload yang membutuhkan koneksi.
- **Bahasa UI:** Bahasa Indonesia, kalimat pendek, ramah.

## 3. Tech Stack & Dependensi

| Kebutuhan | Pilihan |
|---|---|
| Framework | React + Vite |
| Styling | Tailwind CSS |
| Kamera | `navigator.mediaDevices.getUserMedia()` |
| Pengolahan gambar | HTML5 `<canvas>` (tanpa library gambar) |
| Audio | Web Audio API (tanpa file audio) |
| Layar penuh | Fullscreen API |
| QR Code | `qrcode.react` atau `qrcode` (ringan, boleh) |
| Penyimpanan share (opsional) | Supabase Storage / Cloudinary (unsigned preset) / Firebase Storage / server lokal |
| Hosting | Vercel |

Inisialisasi:
```bash
npm create vite@latest expo-photobooth -- --template react
cd expo-photobooth
npm install
npm install -D tailwindcss @tailwindcss/vite   # atau ikuti panduan Tailwind versi terbaru
npm install qrcode.react
```

Catatan: `getUserMedia` hanya berjalan di **HTTPS atau `localhost`**. Vercel sudah HTTPS; untuk uji di jaringan lokal gunakan `localhost`.

## 4. Alur Pengguna (User Flow)

```
Landing → Setup (jumlah pose, frame, filter) → Capture (countdown × N) → Review pose → Result (download / QR / ulang) → [auto reset] → Landing
```

1. **Landing Screen**
   - Judul event/stand, pratinjau contoh photo strip (animasi pelan), tombol besar **"Mulai Foto"**, petunjuk "Tekan Spasi untuk mulai".
   - Kamera belum menyala di sini (hemat daya, lampu kamera mati).
2. **Setup / Pilih Frame**
   - Jumlah pose: **3 atau 4**.
   - Layout: **Strip vertikal** atau **Grid 2×2** (grid hanya untuk 4 pose).
   - Desain frame (3–4 tema) dan filter (Normal, Bright/Glow, B&W, Warm/Vintage).
   - Pratinjau frame langsung berubah saat pilihan diganti. Default sudah terpilih sehingga pengguna bisa langsung menekan **"Lanjut"**.
3. **Sesi Foto (Capture)**
   - Kamera menyala, preview mirror, filter diterapkan pada preview.
   - Aba-aba "Bersiap!" 2 detik → countdown **3-2-1** → flash + shutter → jeda 1–1,5 detik menampilkan hasil pose → countdown berikutnya otomatis.
   - Indikator slot (mis. ● ● ○ ○) menunjukkan pose yang sudah terisi.
4. **Review Pose (opsional tapi disarankan)**
   - Tampilkan miniatur semua pose; pengguna bisa **ulang satu pose** tertentu atau **ulang semua**.
5. **Preview & Share (Result)**
   - Hasil komposit final, tombol **Download**, **Foto Ulang**, **QR Code** (jika upload aktif), tombol **Selesai**.
   - **Auto-reset** ke Landing setelah ±60 detik tanpa interaksi (dengan hitung mundur terlihat).

## 5. Struktur Folder & Tanggung Jawab Komponen

```
src/
├── App.jsx                     # State mesin layar + shortcut global
├── main.jsx
├── index.css                   # Tailwind + keyframes (flash, pulse)
├── config/
│   ├── frames.js               # Definisi frame, slot, warna, teks footer
│   └── booth.js                # Judul event, hashtag, timer, durasi countdown
├── components/
│   ├── LandingView.jsx         # Layar pembuka & tombol mulai
│   ├── FrameSelector.jsx       # Pemilih jumlah pose, layout, frame, filter
│   ├── CameraBooth.jsx         # getUserMedia, countdown, flash, beep, pengambilan frame
│   ├── ReviewView.jsx          # Tinjau/ulang pose individu
│   ├── ResultView.jsx          # Komposit akhir, preview, download, QR
│   └── ui/                     # Button besar, Countdown, SlotIndicator, FullscreenToggle
├── hooks/
│   ├── useCamera.js            # Start/stop stream, daftar kamera, error handling
│   ├── useIdleReset.js         # Timer inaktivitas → reset ke landing
│   └── useHotkeys.js           # Space/Enter/Esc/F
└── utils/
    ├── canvasHelper.js         # Smart crop, filter, compositing frame
    ├── audio.js                # Beep & shutter via Web Audio API
    └── upload.js               # Upload hasil ke storage → URL untuk QR
public/
└── frames/                     # PNG overlay transparan (opsional)
```

Pisahkan logika: komponen hanya mengurus tampilan & alur; semua operasi canvas berada di `canvasHelper.js` agar mudah diuji dan diubah.

## 6. Aturan Teknis Kamera & Canvas (WAJIB)

### 6.1 Akses kamera
```js
const stream = await navigator.mediaDevices.getUserMedia({
  video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
  audio: false,
});
videoRef.current.srcObject = stream;
await videoRef.current.play();
```
- Tunggu `loadedmetadata` sebelum membaca `videoWidth`/`videoHeight`.
- Sediakan pemilih kamera (`enumerateDevices`) di menu tersembunyi, berguna bila memakai webcam eksternal.

### 6.2 Smart Cropping (anti-gepeng)
Jangan meregangkan video 16:9 ke slot dengan rasio lain. Hitung area potong tengah (*cover*) lalu gunakan 9 parameter `drawImage`.
```js
export function getCoverCrop(srcW, srcH, destW, destH) {
  const srcRatio = srcW / srcH;
  const destRatio = destW / destH;
  let sWidth, sHeight, sx, sy;
  if (srcRatio > destRatio) {        // sumber lebih lebar → potong kiri-kanan
    sHeight = srcH;
    sWidth = srcH * destRatio;
    sx = (srcW - sWidth) / 2;
    sy = 0;
  } else {                           // sumber lebih tinggi → potong atas-bawah
    sWidth = srcW;
    sHeight = srcW / destRatio;
    sx = 0;
    sy = (srcH - sHeight) / 2;
  }
  return { sx, sy, sWidth, sHeight };
}

export function drawCover(ctx, source, srcW, srcH, x, y, w, h) {
  const { sx, sy, sWidth, sHeight } = getCoverCrop(srcW, srcH, w, h);
  ctx.drawImage(source, sx, sy, sWidth, sHeight, x, y, w, h);
}
```
Jika frame punya slot berbeda rasio per layout (strip vs grid), hitung crop **per slot**.

### 6.3 Mirroring cerdas
- **Live preview:** `<video className="scale-x-[-1]">` agar terasa seperti cermin.
- **Saat capture:** gambar `<video>` ke canvas **tanpa** flip, sehingga hasil tidak terbalik dan teks pada baju/properti terbaca benar.
- Jangan pernah menerapkan `scale(-1, 1)` pada canvas hasil, kecuali ada opsi eksplisit "mirror hasil".

### 6.4 Pengambilan pose
Simpan tiap pose sebagai **canvas/Blob terpisah (sudah di-crop ke rasio slot)**, bukan menyimpan video. Dengan begitu ulang satu pose mudah dan memori hemat.
```js
export function captureFrame(video, filterId, slotW, slotH) {
  const c = document.createElement('canvas');
  c.width = slotW; c.height = slotH;
  const ctx = c.getContext('2d');
  ctx.filter = FILTERS[filterId].canvas;        // lihat bagian 8
  drawCover(ctx, video, video.videoWidth, video.videoHeight, 0, 0, slotW, slotH);
  ctx.filter = 'none';
  return c;
}
```

### 6.5 Pencahayaan webcam
Sediakan preset filter ringan (bagian 8). Untuk preview, gunakan CSS `filter` pada `<video>`; untuk hasil, gunakan `ctx.filter` pada canvas **dengan parameter yang setara** agar WYSIWYG.

### 6.6 Cleanup stream
```js
useEffect(() => {
  let stream;
  (async () => { stream = await navigator.mediaDevices.getUserMedia(constraints); /* ... */ })();
  return () => stream?.getTracks().forEach((t) => t.stop());
}, []);
```
Lampu indikator kamera harus mati ketika pengguna meninggalkan layar Capture, kembali ke Landing, atau tab ditutup.

## 7. Spesifikasi Frame / Template

Definisikan frame sebagai **data**, bukan kode, di `config/frames.js`, sehingga menambah tema tidak perlu mengubah logika.

```js
export const LAYOUTS = {
  'strip-3': { canvas: [1200, 3600], slots: [[100,100,1000,900],[100,1050,1000,900],[100,2000,1000,900]], footer: [0,2950,1200,650] },
  'strip-4': { canvas: [1200, 3600], slots: [[100,100,1000,720],[100,860,1000,720],[100,1620,1000,720],[100,2380,1000,720]], footer: [0,3140,1200,460] },
  'grid-4':  { canvas: [2400, 2700], slots: [[100,100,1100,800],[1200,100,1100,800],[100,950,1100,800],[1200,950,1100,800]], footer: [0,1900,2400,800] },
};

export const FRAMES = [
  { id: 'kampus', name: 'Kampus', bg: '#0B3C7D', accent: '#FFC400', text: '#FFFFFF', overlay: '/frames/kampus.png' },
  { id: 'fun',    name: 'Ceria',  bg: '#FF6B9D', accent: '#FFE66D', text: '#2B2B2B', overlay: null },
  { id: 'mono',   name: 'Klasik', bg: '#FFFFFF', accent: '#111111', text: '#111111', overlay: null },
];
```
Nilai koordinat di atas contoh; sesuaikan dengan desain. Aturan:
- Format slot: `[x, y, lebar, tinggi]` dalam piksel canvas final.
- Urutan render: **background warna → foto per slot → overlay PNG transparan → teks footer**.
- Bila `overlay` kosong atau gagal dimuat, gambar frame secara programatik (warna + border + teks) sehingga aplikasi tetap berfungsi tanpa aset desainer.
- Footer berisi: nama event/stand, hashtag, tanggal, logo kampus (muat sebelum menggambar: `await img.decode()`).
- Pastikan font kustom sudah dimuat sebelum menggambar teks: `await document.fonts.load('700 64px "NamaFont"')`.
- Overlay PNG harus berukuran sama dengan canvas layout agar tidak perlu di-scale.

## 8. Filter Warna

```js
export const FILTERS = {
  normal: { label: 'Normal',  css: 'none',                                               canvas: 'none' },
  bright: { label: 'Glow',    css: 'brightness(1.15) contrast(1.05) saturate(1.1)',       canvas: 'brightness(1.15) contrast(1.05) saturate(1.1)' },
  bw:     { label: 'B&W',     css: 'grayscale(1) contrast(1.1)',                          canvas: 'grayscale(1) contrast(1.1)' },
  warm:   { label: 'Vintage', css: 'sepia(0.35) saturate(1.2) contrast(1.05) brightness(1.05)', canvas: 'sepia(0.35) saturate(1.2) contrast(1.05) brightness(1.05)' },
};
```
- `ctx.filter` didukung Chrome/Edge/Firefox; Safari lama tidak mendukungnya. Karena booth memakai laptop yang terkontrol, **gunakan Chrome/Edge** dan catat ini di panduan operator. Sediakan fallback (tanpa filter) bila `'filter' in ctx` bernilai `false`.
- Filter default untuk booth redup: **Glow** bisa dijadikan default bila lokasi gelap.

## 9. Standar UI/UX Layar Laptop

- **Fullscreen friendly:** tombol kecil di pojok untuk toggle Fullscreen API; shortcut `F`. Tidak ada elemen browser yang menggangu.
- **Target sentuh/klik besar:** tombol utama minimal tinggi 72px, teks ≥ 24px; jarak baca hingga 2 meter.
- **Kontras tinggi:** latar gelap/berwarna kuat, teks putih/kuning; hindari teks abu-abu tipis.
- **Shortcut keyboard** (via `useHotkeys`):
  | Tombol | Aksi |
  |---|---|
  | `Space` / `Enter` | Mulai / Lanjut / Ambil foto berikutnya |
  | `Esc` | Kembali ke Landing (dengan konfirmasi di layar hasil) |
  | `R` | Foto ulang (di layar Result) |
  | `F` | Toggle fullscreen |
  Cegah *double trigger* (debounce ~400 ms) dan abaikan `Space` saat countdown berjalan.
- **Feedback visual:**
  - Countdown angka sangat besar (≥ 30vh), kontras tinggi, animasi *scale/fade* tiap detik.
  - **Flash putih** layar penuh ±150–250 ms saat jepretan (div absolut, `opacity` transisi).
  - Indikator slot terisi dan teks "Pose 2 dari 4".
- **Feedback audio** via Web Audio API:
  ```js
  let ctx;
  export function beep(freq = 880, ms = 120) {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();     // perlu gestur pengguna pertama
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + ms / 1000);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + ms / 1000);
  }
  export const shutter = () => { beep(1400, 60); setTimeout(() => beep(500, 120), 70); };
  ```
  Beep pendek tiap detik countdown, nada lebih tinggi/panjang saat jepret. Sediakan tombol mute (suasana expo bising/tenang).
- **Retake mudah:** ulang satu pose, ulang semua, atau mulai dari awal; tidak ada konfirmasi berlebihan selain saat membuang hasil akhir.
- **Mikrokopi:** "Bersiap!", "Senyum!", "Pose selanjutnya...", "Keren! Ini hasilmu."
- **Aksesibilitas dasar:** `aria-label` pada tombol ikon, fokus terlihat, jangan hanya mengandalkan warna.

## 10. Share: Download & QR Code

**Download langsung (wajib, bekerja offline):**
```js
export async function downloadResult(blob, name = 'photobooth.jpg') {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
```
Nama file: `photobooth-YYYYMMDD-HHmmss.jpg`.

**QR Code (opsional, perlu internet):**
1. Setelah komposit selesai, unggah Blob ke storage di latar belakang (jangan memblokir tombol Download).
2. Dapatkan URL publik pendek ke **halaman/gambar hasil**.
3. Render QR dari URL tersebut (`<QRCodeCanvas value={url} size={256} />`), bukan dari data gambar base64 (terlalu besar).
4. Tampilkan status: "Menyiapkan QR..." → QR muncul; jika gagal setelah timeout (±10 detik) tampilkan "QR belum tersedia, gunakan tombol Download".

Opsi penyimpanan, urut dari paling mudah:
| Opsi | Catatan |
|---|---|
| Cloudinary (unsigned upload preset) | Paling cepat disiapkan; batasi preset ke folder & ukuran file |
| Supabase Storage | Bucket publik + kebijakan insert anonim; mudah atur masa hapus |
| Firebase Storage | Cocok bila sudah memakai Firebase |
| Server lokal (laptop + Wi-Fi/hotspot) | Tanpa internet; pengunjung harus terhubung ke jaringan yang sama |

Jangan menaruh kunci rahasia (secret key) di kode frontend; gunakan hanya kredensial publik/unsigned.

## 11. State Management & Mode Kiosk

Gunakan state mesin sederhana di `App.jsx`:
```js
const [screen, setScreen] = useState('landing'); // landing | setup | capture | review | result
const [config, setConfig] = useState({ poses: 4, layout: 'strip-4', frameId: 'kampus', filterId: 'normal' });
const [shots, setShots] = useState([]);          // array canvas/Blob per pose
```
- `reset()` mengosongkan `shots`, mengembalikan ke default, menghentikan stream, dan kembali ke Landing.
- `useIdleReset(60_000)`: tanpa interaksi → tampilkan hitung mundur 10 detik → reset otomatis. Nonaktifkan saat countdown/capture berlangsung.
- Revoke semua Object URL saat reset untuk mencegah *memory leak* (booth berjalan berjam-jam).
- Tambahkan **menu operator tersembunyi** (mis. tahan pojok kiri atas 3 detik, atau `Ctrl+Shift+O`) berisi: pilih kamera, mute, durasi countdown, aktif/nonaktif QR, reset total.

## 12. Penanganan Error & Edge Case

| Situasi | Perilaku |
|---|---|
| Izin kamera ditolak | Layar ramah: ikon kamera dicoret, langkah "Klik ikon gembok di address bar → Izinkan kamera", tombol **Coba Lagi** |
| Kamera tidak ditemukan / dipakai aplikasi lain | Pesan jelas + tombol coba lagi + pemilih kamera |
| Stream terputus di tengah sesi | Deteksi event `ended` pada track; tampilkan pesan dan tawarkan ulang sesi, jangan crash |
| Tab disembunyikan / laptop sleep | Hentikan stream; mulai ulang saat kembali |
| Upload gagal / offline | Sembunyikan QR dengan pesan sopan, Download tetap tersedia |
| Penekanan tombol berulang | Debounce; abaikan input saat transisi |
| Layar bukan 16:9 / resolusi kecil | Layout responsif berbasis `vh/vw`; uji 1366×768 dan 1920×1080 |
| Webcam 4:3 atau resolusi rendah | Smart crop tetap benar; jangan upscale berlebihan |

## 13. Performa & Kompresi

- Export final dengan `canvas.toBlob(cb, 'image/jpeg', quality)`; mulai dari kualitas 0.9 dan turunkan bertahap hingga ukuran **~500 KB–1 MB**.
  ```js
  export async function exportJpeg(canvas, maxBytes = 1_000_000) {
    for (let q = 0.92; q >= 0.6; q -= 0.06) {
      const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', q));
      if (blob.size <= maxBytes) return blob;
    }
    return new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.6));
  }
  ```
- Gunakan PNG hanya bila butuh transparansi (jarang untuk hasil akhir).
- Komposit **sekali** di `ResultView` dan cache hasilnya; jangan menggambar ulang di setiap render React (gunakan `useEffect` dengan dependensi jelas atau `useMemo`).
- Preview kamera memakai elemen `<video>` langsung (GPU), bukan menggambar ke canvas tiap frame.
- Kompres aset frame (PNG overlay) dan logo; pra-muat (*preload*) saat Landing agar tidak ada jeda di Result.

## 14. Privasi & Etika

- Beri tahu pengunjung di Landing/Result: "Foto hanya disimpan sementara untuk QR dan dihapus otomatis dalam X jam" (jika upload aktif), atau "Foto tidak disimpan di server" (jika hanya lokal).
- Atur penghapusan otomatis di storage (lifecycle/TTL) atau hapus manual setelah acara.
- Jangan mengirim foto ke pihak ketiga selain storage yang dideklarasikan; jangan menyimpan data pribadi.
- Hapus semua data sesi dari memori saat `reset()`.
- Bila ada minta izin publikasi foto di sosial media stand, lakukan secara opt-in terpisah.

## 15. Deployment (Vercel) & Persiapan Hari-H

**Deployment:**
```bash
npm run build          # pastikan tanpa error
npx vercel --prod      # atau hubungkan repo GitHub ke Vercel
```
- Set environment variable (`VITE_*`) di dashboard Vercel untuk kredensial publik storage.
- Setelah deploy, uji di perangkat booth asli, bukan hanya laptop developer.

**Persiapan hari-H (checklist operator):**
- Laptop terhubung charger, mode *sleep* dimatikan, notifikasi sistem dimatikan, brightness maksimal.
- Buka dengan Chrome/Edge, URL produksi, tekan `F` untuk fullscreen; pin tab.
- Izin kamera sudah diberikan permanen untuk domain tersebut.
- Pencahayaan: lampu ring light/LED di depan pengunjung, bukan di belakang; latar polos rapi.
- Posisi: laptop setinggi mata, tanda lantai (garis) untuk tempat berdiri, tulisan petunjuk singkat "Tekan SPASI untuk mulai".
- Internet cadangan: hotspot ponsel; tetap uji bahwa mode offline (download) berfungsi.
- Cadangan: video/PDF contoh strip, dan kamera eksternal.
- Pertimbangkan PWA/caching aset agar halaman tetap bisa dimuat bila sinyal putus setelah pemuatan pertama.

## 16. Roadmap Pengerjaan (MVP → Polish)

| Fase | Isi | Hasil |
|---|---|---|
| **1. MVP (hari 1–2)** | Landing, kamera preview mirror, countdown, 4 pose, komposit strip 1 frame, download | Bisa dipakai di booth |
| **2. Pengalaman (hari 3)** | Pilih jumlah pose/frame/filter, flash + beep, review & ulang pose, shortcut, fullscreen | Terasa seperti photobooth sungguhan |
| **3. Branding (hari 4)** | Frame desain kampus (PNG overlay), footer logo/hashtag/tanggal, animasi, mikrokopi | Siap promosi |
| **4. Share (hari 5)** | Upload + QR Code, auto-reset, menu operator, penanganan error | Siap hari-H |
| **5. Uji & Latihan (hari 6)** | Uji tekanan di lokasi, perbaiki bug, siapkan cadangan | Dry run sukses |

## 17. Ide Fitur Tambahan (Opsional)

- **Stiker/emoji overlay** yang bisa dipilih sebelum sesi (digambar di canvas).
- **Mode grup:** zoom-out/crop lebih lebar dan teks "Ajak teman!".
- **Mode GIF/Boomerang** dari beberapa frame berurutan (hanya bila library ringan dan tidak memperlambat).
- **Layout tambahan:** polaroid, kartu pos, kolase 6 foto.
- **Counter pengunjung** lokal ("Foto ke-123 hari ini") untuk bahan evaluasi stand.
- **Galeri live** di monitor kedua (hanya foto yang disetujui pengunjung).
- **Ajakan sosial:** teks hashtag dan QR ke akun Instagram stand di layar hasil.
- **Tema musiman/jurusan** yang bisa diganti via `config/frames.js`.

## 18. Checklist Pengujian & Definition of Done

**Fungsional**
- [ ] Alur Landing → Result selesai < 2 menit tanpa mouse (hanya keyboard).
- [ ] Preview mirror, hasil capture **tidak** mirror; teks pada baju terbaca benar.
- [ ] Tidak ada gambar gepeng pada semua layout (strip-3, strip-4, grid-4).
- [ ] Filter preview setara dengan hasil akhir.
- [ ] Ulang satu pose dan ulang semua bekerja.
- [ ] Download menghasilkan file JPEG 500 KB–1 MB.
- [ ] QR membuka foto yang benar; bila offline aplikasi tidak error.
- [ ] Lampu kamera mati saat kembali ke Landing/menutup tab.
- [ ] Auto-reset berjalan dan tidak mengganggu sesi yang sedang berlangsung.

**Ketahanan**
- [ ] Izin kamera ditolak → pesan jelas & tombol coba lagi.
- [ ] Sesi 100+ kali berturut-turut tanpa penurunan performa (cek memori).
- [ ] Uji di 1366×768 dan 1920×1080, Chrome & Edge.
- [ ] Uji dengan pencahayaan redup dan dengan sinyal lambat.

**Kualitas**
- [ ] Kontras teks tinggi, tombol besar, terbaca dari 2 meter.
- [ ] Branding (logo, hashtag, tanggal) benar di semua frame.
- [ ] Tidak ada library berat yang tidak perlu (lihat bagian 19).

Definition of Done: seluruh item di atas tercentang dan satu orang yang belum pernah melihat aplikasi bisa menghasilkan photo strip tanpa dibantu.

## 19. Batasan & Larangan

- Jangan menambahkan library berat yang tidak perlu untuk manipulasi gambar dasar; utamakan **HTML5 Canvas API**. (Library kecil untuk QR Code diperbolehkan.)
- Jangan meregangkan (*stretch*) video ke slot; selalu gunakan smart crop.
- Jangan merekam video atau menyimpan stream; simpan hanya hasil jepretan yang diperlukan.
- Jangan menaruh secret key atau kredensial berprivilege di kode frontend.
- Jangan memblokir fitur inti (foto + download) dengan ketergantungan internet.
- Pastikan semua stream kamera dibersihkan (`MediaStreamTrack.stop()`) di *cleanup function* `useEffect` agar lampu indikator kamera laptop mati ketika pengguna keluar dari sesi foto.
- Jangan menggunakan `localStorage` untuk menyimpan foto pengunjung; hapus semua data sesi saat reset.
- Jangan menambahkan langkah, form, atau login yang memperlambat alur self-service.