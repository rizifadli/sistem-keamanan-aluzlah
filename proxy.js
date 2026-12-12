export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok:false, error:"METHOD_NOT_ALLOWED", message:"Method tidak diizinkan." });
  }
  const gasUrl = process.env.GAS_WEB_APP_URL;
  const secret = process.env.PROXY_SECRET;
  if (!gasUrl || !secret) return res.status(500).json({ok:false,error:"SERVER_CONFIG_MISSING",message:"Konfigurasi server belum lengkap."});
  const started = Date.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 27000);
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return res.status(400).json({ ok:false, error:"INVALID_REQUEST", message:"Format permintaan tidak valid." });
    }
    const payload = {...body, proxySecret: secret};
    const upstream = await fetch(gasUrl, {
      method:"POST",
      headers:{"Content-Type":"text/plain;charset=utf-8"},
      body:JSON.stringify(payload),
      redirect:"follow",
      signal: controller.signal
    });
    const raw = await upstream.text();
    let data;
    try { data = JSON.parse(raw); } catch { data = {ok:false,error:"INVALID_UPSTREAM_RESPONSE",message:"Respons backend tidak valid. Periksa URL deployment Apps Script."}; }
    res.setHeader("Server-Timing", `backend;dur=${Date.now()-started}`);
    return res.status(upstream.ok ? 200 : 502).json(data);
  } catch (e) {
    const message = e && e.name === "AbortError"
      ? "Backend melewati batas waktu 27 detik. Periksa proses Apps Script."
      : "Backend tidak dapat dihubungi.";
    return res.status(502).json({ok:false,error:"UPSTREAM_FAILED",message});
  } finally {
    clearTimeout(timeout);
  }
}
