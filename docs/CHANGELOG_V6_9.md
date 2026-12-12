# Changelog v6.9

- Cache-busting asset versions and no-store response headers prevent browsers/CDN from continuing to serve stale app.js/app.css after deployment.
- Dashboard now visibly includes permission and violation percentages plus a 12-month statistical balance table (from v6.8).
- Student data includes class, dormitory, and room filters and a clickable violation count (from v6.8).
- Violation count/detail matching now supports internal SantriID, NIS, and legacy name-only records.
- Patrol attendance photo is fetched through an authenticated Apps Script endpoint and displayed in an in-app modal rather than redirecting to Drive (from v6.8).
- Loading feedback is rendered immediately for uncached views; cached dashboard/record views remain available while fresh data is fetched.

## Notes
Login and data retrieval still require a network round trip to Google Apps Script; client-side code cannot remove that server/network latency. This version improves perceived wait time and prevents stale frontend assets.

## Deployment penting

Setelah mengganti file di Vercel, pastikan deployment dari commit terbaru berstatus Ready. Buka aplikasi dengan hard refresh (Ctrl+Shift+R). Asset `app.js` dan `app.css` memakai query versi `v=6.9` dan header no-cache agar browser tidak memakai bundle lama.

File Apps Script yang harus diperbarui: `10_Records.gs`, `11_Operations.gs`, dan `20_Api.gs`. Setelah mengganti isi file, deploy sebagai New version.
