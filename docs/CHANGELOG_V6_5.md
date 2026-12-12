# Changelog V6.5

## Revisi UI dan operasional
- Menambahkan blok tanda tangan Penanggung Jawab dan Kepala Bidang Keamanan pada bukti perizinan (pratinjau dan PDF).
- Menambahkan nama jadwal dan status pada pengelolaan jadwal patroli, dengan kolom data NamaJadwal ditambahkan secara kompatibel di akhir sheet JadwalPatroli.
- Menambahkan modul Pemberitahuan untuk jadwal patroli mingguan, kebersihan, kegiatan, dan pengumuman.
- Admin Keamanan dan Super Admin dapat membuat, mengubah, dan menghapus pemberitahuan.
- Seluruh role pengguna dapat membaca pemberitahuan; hak tulis tetap divalidasi di backend.
- Setup database menambahkan sheet Pemberitahuan dan kolom NamaJadwal tanpa menghapus data lama.

## Penerapan
Setelah memperbarui project:
1. Deploy ulang frontend ke Vercel.
2. Perbarui file Apps Script dengan seluruh file di `apps-script/src`.
3. Jalankan `setupDatabase()` sekali dari editor Apps Script untuk menambahkan sheet/kolom baru.
4. Deploy versi baru Web App Apps Script, lalu pastikan konfigurasi proxy tetap menggunakan URL deployment terbaru.
