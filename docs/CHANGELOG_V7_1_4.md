# Changelog v7.1.4

## Perubahan
1. **Percepatan pemuatan dari login ke halaman utama:**
   - Menghapus layar splash `.boot`, kartu loading perantara (`loading-card`), dan jeda `setTimeout` pada prefetch data.
   - Endpoint `login` di backend Apps Script (`04_Auth.gs`) kini langsung menyertakan ringkasan `dashboard` dalam satu kali respons autentikasi sehingga halaman utama langsung menampilkan angka operasional dan grafik seketika setelah login tanpa menunggu round-trip jaringan kedua.
   - Memperbarui versi aset (`?v=7.1.4`) pada `index.html` agar browser langsung memuat bundle terbaru.
2. **Filter tahun ketik pada Statistik Perizinan dan Statistik Pelanggaran:**
   - Mengubah filter tahun pada kartu **Statistik Perizinan** dan menambahkan filter tahun pada kartu **Statistik Pelanggaran** menggunakan input angka yang dapat diketik (`1`–`9999`), seragam dengan panel tab **Persentase Perizinan** dan **Persentase Pelanggaran**.

## Penerapan
1. Upload file frontend terbaru (`index.html`, `app.js`, `app.css`) ke repository GitHub dan redeploy Vercel.
2. Perbarui file `apps-script/src/04_Auth.gs` di Google Apps Script dan deploy versi baru Web App agar ringkasan dashboard langsung terkirim saat login.
