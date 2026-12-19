# Supabase Storage untuk QR Photobooth

Fitur QR bersifat tambahan dan hanya membutuhkan internet. Foto tetap dibuat di browser, dan tombol **Download** tetap bekerja tanpa Supabase atau koneksi internet.

## 1. Buat bucket

Di Supabase Dashboard:

1. Buka **Storage** lalu pilih **New bucket**.
2. Beri nama `photobooth`.
3. Aktifkan **Public bucket** agar URL foto dapat dibuka langsung.
4. Atur **File size limit** ke `1 MB`.
5. Atur **Allowed MIME types** hanya ke `image/jpeg`.
6. Simpan bucket.

Bucket publik mengizinkan pembacaan objek melalui URL publik. Nama objek berupa UUID acak, tetapi URL publik tetap dapat dibuka siapa pun yang memilikinya. Jangan membagikan URL selain melalui QR pengunjung.

## 2. Atur kebijakan Storage

Jalankan kebijakan berikut di **SQL Editor**:

```sql
create policy "Anonymous uploads to photobooth"
on storage.objects
for insert
to anon
with check (bucket_id = 'photobooth');
```

Jangan tambahkan kebijakan `SELECT`, `UPDATE`, atau `DELETE` untuk role `anon`. Periksa juga kebijakan yang sudah ada pada `storage.objects`; hapus kebijakan anonim lain yang memberi akses list, baca tabel, ubah, atau hapus objek. Bucket tetap publik untuk permintaan URL langsung, tanpa mengaktifkan izin list isi bucket.

## 3. Environment lokal

Salin `.env.example` menjadi `.env.local`, lalu isi URL project dan **anon/public key** dari **Project Settings → API**:

```dotenv
VITE_SUPABASE_URL=https://PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=PUBLIC_ANON_KEY
```

Jangan masukkan `service_role` key ke file frontend, Vercel variables berawalan `VITE_`, atau repository. File `.env` dan `.env.*` diabaikan Git; `.env.example` hanya berisi nama variabel.

## 4. Environment di Vercel

1. Buka project di Vercel, lalu **Settings → Environment Variables**.
2. Tambahkan `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`.
3. Pilih environment yang digunakan (**Production**, dan bila perlu **Preview**/**Development**).
4. Simpan lalu lakukan redeploy. Vite membaca `VITE_*` saat build.

## 5. Hapus foto setelah acara

Hapus foto secara manual lewat **Storage → photobooth**: pilih objek yang tersimpan lalu pilih **Delete**. Untuk memeriksa daftar objek melalui SQL Editor (akses operator tepercaya saja):

```sql
select name, created_at
from storage.objects
where bucket_id = 'photobooth'
order by created_at;
```

Jangan menghapus baris `storage.objects` dengan `DELETE` SQL; hapus objek melalui Storage Dashboard atau Storage API agar file di penyimpanan ikut dihapus. Untuk penghapusan terjadwal, gunakan Supabase Edge Function yang berjalan dengan secret `service_role` di sisi server, menghapus objek melalui Storage API, lalu jadwalkan pemanggilannya dengan Supabase Cron. Jangan pernah mengirim secret itu ke browser.

## 6. Jika project Free ter-pause

Project Free dapat dijeda setelah satu minggu tidak aktif. Buka project di Supabase Dashboard dan pilih opsi **Restore/Resume project** yang tersedia, tunggu layanan aktif kembali, lalu uji QR. Jika environment atau bucket diubah, redeploy aplikasi Vercel.
