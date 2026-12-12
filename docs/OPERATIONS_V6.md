# Operasional dan migrasi v6

## Perubahan data tanpa menghapus data lama

Jalankan `setupDatabase()` satu kali pada project Apps Script yang sama dan spreadsheet yang sama. Setup menambahkan kolom `InvoiceFileId`, `InvoiceFileUrl`, `PetugasIDs`, `NamaPetugasGrup` dan membuat sheet `Evaluasi` jika belum ada. Kolom lama `SuratFileId` dan `SuratFileUrl` tetap dipertahankan untuk kompatibilitas. Data lama tidak dihapus.

## Regu patroli

- Super Admin memilih petugas aktif dalam daftar checkbox. Lima akun pertama dipilih otomatis sebagai titik awal, tetapi jumlahnya dapat ditambah atau dikurangi.
- Regu dapat diubah kemudian melalui tombol **Atur Regu**.
- Backend memvalidasi bahwa akun yang absen adalah anggota regu dan tanggal absen sama dengan tanggal jadwal.
- Jadwal lama yang ditugaskan kepada `ALL` tetap dapat dibaca untuk kompatibilitas; jadwal baru selalu menyimpan daftar anggota eksplisit.

## Invoice perizinan

- Setiap data izin yang baru dibuat atau diedit menghasilkan PDF bukti perizinan/invoice di Google Drive.
- Tautan disimpan pada `InvoiceFileUrl`; aplikasi menampilkan **Lihat / Unduh Invoice**.
- Data izin lama tidak otomatis diproses ulang massal. Buka dan simpan ulang/edit data lama untuk membuat invoice baru.
- Invoice mengikuti data yang tersimpan: santri, jenis izin, tujuan, alasan, rentang tanggal, jam keluar/kembali, status, dan petugas persetujuan.

## Evaluasi dan akses role

- Hanya role `SUPER_ADMIN` dapat membuat evaluasi. Validasi ini dilakukan di backend.
- Target dapat berupa seluruh role (`ALL`) atau satu/beberapa role: `ADMIN_KEAMANAN`, `PETUGAS_PATROLI`, `PIMPINAN`.
- Setiap role hanya menerima evaluasi yang ditargetkan kepada rolenya; Super Admin dapat melihat semua evaluasi.
- AuditLog tetap digunakan sebagai catatan teknis internal, tetapi menu Audit Log diganti Evaluasi.

## Deployment

1. Update file backend `.gs` dari folder `apps-script/src/` ke project Apps Script yang sama.
2. Jalankan `setupDatabase()` satu kali dan periksa log eksekusi.
3. Deploy Apps Script sebagai versi Web App baru; pertahankan Script Properties dan izin Google Drive yang sudah ada.
4. Upload isi folder v6 ke root repository frontend (replace file yang sama), lalu redeploy Vercel.
5. Jalankan uji setiap role, regu, absensi, invoice, dan evaluasi sebelum penggunaan operasional.

Pengujian sintaks JavaScript/Apps Script dan struktur paket telah dilakukan. Uji end-to-end tetap harus dilakukan pada deployment Apps Script/Vercel milik pengelola karena memerlukan Spreadsheet, Drive, akun, dan secret aktual.
