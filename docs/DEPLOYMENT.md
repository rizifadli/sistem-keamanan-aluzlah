# Deployment
1. Buat spreadsheet dan Apps Script standalone.
2. Tambahkan file-file `.gs` dari `apps-script/src` ke project Apps Script. Nama file numerik membantu urutan tetapi Apps Script menyatukan global scope.
3. Isi Script Properties: `SPREADSHEET_ID`, `PROXY_SECRET`, `APP_TIMEZONE`; `PASSWORD_PEPPER` dibuat saat setup.
4. Jalankan `setupDatabase()`.
5. Isi `INITIAL_ADMIN_USERNAME` dan `INITIAL_ADMIN_PASSWORD` di Script Properties, lalu jalankan `createInitialAdmin()`. Hapus otomatis setelah berhasil.
6. Deploy Web App, execute as owner, access Anyone. Pastikan endpoint hanya dipakai lewat proxy yang memiliki secret.
7. Push folder proyek ke GitHub. Import repo ke Vercel.
8. Atur `GAS_WEB_APP_URL`, `PROXY_SECRET` di Vercel, lalu redeploy.
9. Uji login, role, CRUD, audit, dan backup.

## Struktur frontend untuk Vercel
Frontend versi ini sengaja ditempatkan di root repository agar cocok dengan repository GitHub yang menggunakan file `index.html`, `app.js`, dan `app.css` di tingkat teratas. Jangan mengatur Output Directory ke `public`. Gunakan Root Directory `./` (root repository), Framework Preset `Other`, dan biarkan Build Command serta Output Directory kosong. Endpoint proxy tetap berada di `api/proxy.js` dan dipanggil frontend melalui `/api/proxy`.
