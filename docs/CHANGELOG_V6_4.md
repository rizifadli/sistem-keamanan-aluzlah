# Al-Uzlah v6.4 — Permission preview & patrol schedule listing

## Bukti perizinan
- Backend now returns `previewHtml` together with the PDF base64 payload.
- Frontend displays the generated, escaped HTML document directly in the modal instead of embedding a PDF in an iframe. This avoids browser/embed restrictions that produced the blocked-content panel.
- PDF download still uses the PDF bytes returned by Apps Script and a temporary Blob URL.
- No Google Drive viewer is used.

## Jadwal patroli
- `patrol.list` normalizes Status and Hari values (case and surrounding whitespace).
- It accepts dates stored as ISO dates, Date cells, or `dd/MM/yyyy`.
- It returns `templateCount` for clearer empty-state diagnostics.
- It expands each weekly template to matching dates in the selected year/month and preserves the member-only filtering for patrol users.

## Files changed
- `apps-script/src/11_Operations.gs`
- `app.js`
- `app.css`

No database schema changes. No new Script Properties. Backend and frontend API action names remain unchanged.
