import { writeJSON, readJSON, allowRate, getClientAddress, hashText, json } from "../lib/store.js";
export async function onRequest({ request }) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: { "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" } });
  if (request.method === "POST") {
    const address = await hashText(getClientAddress(request));
    if (!await allowRate(`limits/share_${address}.json`, 5, 60 * 60 * 1000)) return json({ error: "Terlalu banyak membuat link. Coba lagi nanti." }, 429);
    let body; try { body = await request.json(); } catch { return json({ error: "JSON tidak valid." }, 400); }
    if (!Array.isArray(body.messages) || !body.messages.length || body.messages.length > 100) return json({ error: "Isi chat tidak valid." }, 400);
    const messages = body.messages.map(m => ({ role: m.role === "user" ? "user" : "assistant", text: String(m.text || "").slice(0, 12000) }));
    const total = messages.reduce((n, m) => n + m.text.length, 0);
    if (total > 180000) return json({ error: "Percakapan terlalu besar untuk dibagikan." }, 413);
    const id = crypto.randomUUID().replaceAll("-", "");
    await writeJSON(`shares/${id}.json`, { id, title: String(body.title || "Percakapan FRISS AI").slice(0, 100), messages, createdAt: Date.now(), expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000 });
    return json({ ok: true, id, expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000 });
  }
  if (request.method === "GET") {
    const id = new URL(request.url).searchParams.get("id") || "";
    if (!/^[a-f0-9]{32}$/.test(id)) return json({ error: "Link tidak valid." }, 400);
    const share = await readJSON(`shares/${id}.json`);
    if (!share || share.expiresAt < Date.now()) return json({ error: "Link sudah kedaluwarsa atau tidak ditemukan." }, 404);
    return json({ title: share.title, messages: share.messages, expiresAt: share.expiresAt });
  }
  return json({ error: "Method tidak diizinkan." }, 405);
}
