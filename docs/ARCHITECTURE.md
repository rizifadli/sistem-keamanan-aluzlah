# Arsitektur
Browser tidak berkomunikasi langsung dengan Apps Script. Browser mengirim JSON ke `/api/proxy`; Vercel menambahkan `PROXY_SECRET` dari Environment Variables dan meneruskan request ke Apps Script Web App. Apps Script memvalidasi secret, token sesi, dan izin role sebelum membaca/menulis Google Sheets.

Alur: Browser → Vercel Function → Apps Script → Google Sheets/Drive.
Jangan letakkan secret proxy, pepper password, atau token admin di source frontend/GitHub.
