const APP = Object.freeze({
  NAME: 'Sistem Manajemen Keamanan Al-Uzlah',
  VERSION: '1.0.0',
  SESSION_HOURS: 12,
  PAGE_SIZE: 50,
  ROLES: ['SUPER_ADMIN','ADMIN_KEAMANAN','PETUGAS_PATROLI','PIMPINAN'],
  TABLES: {
    Users: ['UserID','Username','Nama','PasswordHash','PasswordSalt','Role','Status','CreatedAt','UpdatedAt','LastLogin'],
    Sessions: ['SessionID','UserID','TokenHash','ExpiresAt','CreatedAt','Revoked'],
    Santri: ['SantriID','NIS','Nama','Kelas','Asrama','Kamar','JenisKelamin','Status','KontakWali','Catatan','CreatedAt','UpdatedAt','Alamat'],
    Perizinan: ['IzinID','SantriID','NamaSantri','JenisIzin','Tujuan','Alasan','TanggalMulai','TanggalSelesai','JamKeluar','JamKembali','Status','DisetujuiOleh','Catatan','CreatedAt','UpdatedAt','SuratFileId','SuratFileUrl'],
    Pelanggaran: ['PelanggaranID','SantriID','NamaSantri','Kategori','JenisPelanggaran','Deskripsi','Lokasi','Tanggal','Tingkat','Tindakan','Petugas','Status','CreatedAt','UpdatedAt'],
    Patroli: ['PatroliID','PetugasID','NamaPetugas','Area','WaktuMulai','WaktuSelesai','Temuan','Tindakan','Status','Latitude','Longitude','CreatedAt'],
    Dokumen: ['DokumenID','Judul','Kategori','Deskripsi','DriveFileId','FileUrl','AksesRole','UploadedBy','CreatedAt','IsiSurat'],
    AuditLog: ['LogID','ActorID','ActorName','Action','Entity','EntityID','Detail','CreatedAt'],
    MigrationHistory: ['Version','AppliedAt','AppliedBy'],
    JadwalPatroli: ['JadwalID','Tanggal','JamMulai','JamSelesai','Area','PetugasID','NamaPetugas','Catatan','DibuatOleh','CreatedAt','Status'],
    KehadiranPatroli: ['KehadiranID','JadwalID','PetugasID','NamaPetugas','TanggalAbsen','JamAbsen','FotoFileId','FotoUrl','Catatan','CreatedAt']
  }
});
const PERMISSIONS = Object.freeze({
  SUPER_ADMIN: ['*'],
  ADMIN_KEAMANAN: ['dashboard.read','santri.*','izin.*','pelanggaran.*','patroli.read','dokumen.*','users.read','users.create','audit.read'],
  PETUGAS_PATROLI: ['dashboard.read','patroli.read','patroli.attend','pelanggaran.create','pelanggaran.read','santri.read'],
  PIMPINAN: ['dashboard.read','santri.read','izin.read','pelanggaran.read','patroli.read','dokumen.read','audit.read','evaluasi.read']
});
