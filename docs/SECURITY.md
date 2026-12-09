# Checklist keamanan sebelum produksi
- [ ] Secret proxy acak minimal 32 karakter; sama pada Vercel dan Script Properties.
- [ ] `PASSWORD_PEPPER` hanya di Script Properties; jangan pernah commit.
- [ ] Akun awal dibuat sekali, kredensial awal segera dihapus dari Script Properties.
- [ ] Setiap role diuji untuk seluruh aksi; backend tetap menjadi otoritas izin.
- [ ] Aktifkan 2-step verification akun Google pemilik Apps Script.
- [ ] Batasi editor spreadsheet dan folder Drive hanya kepada petugas berwenang.
- [ ] Jadwalkan backup spreadsheet dan uji pemulihan.
- [ ] Tinjau retensi audit log, sesi, dan data pribadi.
- [ ] Tambahkan rate limiting/WAF di proxy bila trafik publik meningkat.
- [ ] Uji input, IDOR, session replay, akses file Drive, dan eskalasi role.
- [ ] Jangan gunakan data asli sebelum UAT dan audit keamanan.
Catatan: hash password iterated HMAC adalah kompromi kompatibilitas Apps Script; backend produksi dengan Argon2id/bcrypt lebih disarankan.
