# Changelog v7.0.1

## Perbaikan tampilan tanggal
- Memperbaiki tampilan tanggal ISO dari backend yang berakhiran `T00:00:00` agar bagian waktu tengah malam tidak ditampilkan.
- Perubahan dilakukan di frontend (`app.js`) pada fungsi escaping tampilan, sehingga data asli di Google Sheets dan backend tidak diubah.
- Timestamp yang memiliki waktu selain tengah malam tetap ditampilkan apa adanya.
