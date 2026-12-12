# Operasional v5

## Jadwal dan kehadiran patroli
Sheet baru:
- `JadwalPatroli`: satu baris untuk satu jadwal, berisi tanggal, jam, area, petugas tujuan, dan status.
- `KehadiranPatroli`: satu baris untuk satu kehadiran petugas pada satu jadwal, berisi waktu absensi dan referensi foto Drive.

Aksi API:
- `patrol.list` — daftar jadwal dan kehadiran berdasarkan tahun/bulan/tanggal.
- `patrol.users` — daftar akun Petugas Patroli aktif (Super Admin).
- `patrol.create` — membuat jadwal (Super Admin).
- `patrol.attend` — menyimpan absensi selfie (Petugas Patroli).

Duplikasi absensi untuk kombinasi jadwal/petugas dicegah dengan lock server-side.

## Surat dan PDF
- `documents.generate` menyimpan isi surat dan file PDF di Google Drive.
- `records.save` pada modul `izin` membuat PDF surat perizinan otomatis saat data baru disimpan maupun diperbarui.
- Sheet `Perizinan` memakai kolom tambahan `SuratFileId` dan `SuratFileUrl`.
- Sheet `Dokumen` memakai kolom tambahan `IsiSurat`.

## Migrasi
Jalankan `setupDatabase()` setelah mengganti semua file backend. Fungsi akan menambah kolom yang belum ada di ujung sheet dan membuat dua sheet patroli baru. Kolom lama tidak dihapus; kolom `Tujuan` lama di sheet Perizinan tetap dibiarkan untuk kompatibilitas, tetapi tidak digunakan oleh UI/API v5.
