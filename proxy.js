export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok:false, error:"METHOD_NOT_ALLOWED" });
  }
  const gasUrl = process.env.GAS_WEB_APP_URL;
  const secret = process.env.PROXY_SECRET;
  if (!gasUrl || !secret) return res.status(500).json({ok:false,error:"SERVER_CONFIG_MISSING"});
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    const payload = {...body, proxySecret: secret};
    const upstream = await fetch(gasUrl, {
      method:"POST",
      headers:{"Content-Type":"text/plain;charset=utf-8"},
      body:JSON.stringify(payload),
      redirect:"follow"
    });
    const raw = await upstream.text();
    let data;
    try { data = JSON.parse(raw); } catch { data = {ok:false,error:"INVALID_UPSTREAM_RESPONSE"}; }
    return res.status(upstream.ok ? 200 : 502).json(data);
  } catch (e) {
    return res.status(502).json({ok:false,error:"UPSTREAM_FAILED"});
  }
}
