# Changelog V6.6 – Revisi Jadwal Patroli

## Perubahan
- Menghapus input tanggal mulai/masa berlaku dari formulir jadwal patroli.
- Menghapus pilihan anggota regu dari formulir jadwal patroli.
- Jadwal sekarang berulang setiap minggu berdasarkan hari yang dipilih.
- Jadwal aktif ditampilkan kepada seluruh role yang memiliki akses baca patroli, termasuk Petugas Patroli.
- Petugas Patroli dapat melakukan absensi selfie pada hari jadwal tanpa harus ditugaskan sebagai anggota regu.
- Admin Keamanan dan Super Admin dapat membuat serta mengedit jadwal patroli.
- Memperbaiki pesan kosong dan pemuatan daftar jadwal agar kegagalan API terlihat jelas.
- Data lama pada sheet JadwalPatroli tetap digunakan; kolom anggota lama tidak dihapus dan diabaikan oleh alur baru.

## Penerapan
1. Deploy frontend terbaru ke Vercel.
2. Perbarui file `00_Config.gs` dan `11_Operations.gs` di Apps Script dari folder `apps-script/src`.
3. Simpan dan deploy Apps Script sebagai versi baru.
4. Pastikan proxy frontend tetap menunjuk ke URL Web App GAS deployment terbaru.
5. Tidak perlu menjalankan reset database atau menghapus sheet.
