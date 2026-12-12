# Al-Uzlah v6.2 — Perizinan & Jadwal Patroli Mingguan

- Kolom Tujuan dihapus dari formulir dan tabel manajemen perizinan.
- Status perizinan menggunakan pilihan yang sama dengan status Data Santri: AKTIF, NONAKTIF, CUTI, LULUS, KELUAR.
- Setelah menyimpan perizinan, PDF dibuat sebagai data langsung dari Apps Script dan ditampilkan dalam pratinjau frontend dengan tombol Unduh. Tidak perlu membuka Google Drive.
- Jadwal patroli menjadi template mingguan per hari (Senin–Minggu), memakai tanggal mulai berlaku dan berulang otomatis setiap minggu.
- Absensi divalidasi oleh backend berdasarkan role petugas, anggota regu, hari, tanggal, dan duplikasi absensi pada tanggal yang sama.
- Tambahan kolom database: JadwalPatroli.Hari dan KehadiranPatroli.TanggalJadwal.

Catatan migrasi: jadwal patroli lama yang tidak memiliki nilai Hari tetap tersimpan tetapi tidak diperlakukan sebagai jadwal berulang. Buat ulang/atur menjadi template mingguan melalui menu patroli. Data lama tidak dihapus.
