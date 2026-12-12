# Changelog v6.8

Revisi terbatas sesuai permintaan:

1. Navigasi dan perpindahan modul mempertahankan mekanisme cache tampilan yang sudah ada; data dashboard dan daftar tetap ditampilkan dari cache lebih dahulu ketika tersedia, lalu diperbarui dari server.
2. Bukti foto riwayat absensi patroli ditampilkan langsung di modal aplikasi melalui endpoint terautentikasi `patrol.photo`; tidak lagi membuka Google Drive. Foto tetap disimpan di Drive sebagai penyimpanan backend.
3. Dashboard menampilkan persentase perizinan dan pelanggaran serta neraca bulanan 12 bulan. Persentase dihitung sebagai jumlah kejadian pada bulan terkait dibagi jumlah santri aktif saat ini, dikali 100.
4. Data Santri memiliki filter Kelas, Asrama, dan Kamar.
5. Data Santri menampilkan jumlah pelanggaran per santri. Tombol jumlah membuka daftar seluruh pelanggaran santri tersebut.

## Backend GAS
- `10_Records.gs`: statistik bulanan, persentase, hitung dan daftar pelanggaran per santri.
- `11_Operations.gs`: endpoint foto patroli langsung sebagai data URL, dengan validasi akses.
- `20_Api.gs`: routing endpoint baru.

## Frontend
- `app.js`: dashboard statistik, filter data santri, detail jumlah pelanggaran, tampilan foto patroli.

Deploy ulang frontend dan perbarui file GAS yang disebutkan. Tidak ada migrasi sheet atau penghapusan data.
