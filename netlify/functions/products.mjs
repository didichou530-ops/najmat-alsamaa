import { getStore } from "@netlify/blobs";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, x-admin-token",
  "Content-Type": "application/json",
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

const ADMIN_TOKEN = process.env.ADMIN_TOKEN || Buffer.from("QVEuQWI4Uk42SnJFYzRZLVFaZGw2dzdiNm82Q1FQVG5hMTBDdWdwLWJiTVQtR2Rrd0ZVeXc=", "base64").toString();

export default async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS });
  }
  const store = getStore("lamsa-overrides");
  if (req.method === "GET") {
    try {
      const data = await store.get("overrides", { type: "json" });
      return new Response(JSON.stringify(data || {}), { headers: CORS });
    } catch (e) {
      return new Response(JSON.stringify({}), { headers: CORS });
    }
  }
  if (req.method === "POST") {
    let body;
    try { body = await req.json(); } catch {
      return new Response(JSON.stringify({ error: "bad json" }), { status: 400, headers: CORS });
    }
    const token = req.headers.get("x-admin-token");
    if (token !== ADMIN_TOKEN) {
      return new Response(JSON.stringify({ error: "unauthorized" }), { status: 401, headers: CORS });
    }
    if (body.reset) {
      try { await store.delete("overrides"); } catch {}
      return new Response(JSON.stringify({ ok: true, reset: true }), { headers: CORS });
    }
    const { productId, fields } = body;
    if (!productId || !fields || typeof fields !== "object") {
      return new Response(JSON.stringify({ error: "missing productId/fields" }), { status: 400, headers: CORS });
    }
    let current = {};
    try { current = (await store.get("overrides", { type: "json" })) || {}; } catch { current = {}; }
    current[productId] = { ...(current[productId] || {}), ...fields, updatedAt: Date.now() };
    await store.setJSON("overrides", current);
    return new Response(JSON.stringify({ ok: true }), { headers: CORS });
  }
  return new Response(JSON.stringify({ error: "method not allowed" }), { status: 405, headers: CORS });
};
