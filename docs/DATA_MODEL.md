# Data model v5
Sheet utama: Users, Sessions, Santri, Perizinan, Pelanggaran, Patroli (legacy), Dokumen, AuditLog, MigrationHistory, JadwalPatroli, KehadiranPatroli.
`setupDatabase()` membuat sheet yang belum ada dan menambahkan header baru di ujung sheet lama. Tidak menghapus kolom lama atau data.
Santri menggunakan `Alamat` (data lama di `Catatan` disalin jika `Alamat` kosong). Perizinan menyimpan `SuratFileId` dan `SuratFileUrl`. Dokumen menyimpan `IsiSurat`.
