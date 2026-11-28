import { readJSON, writeJSON, isAdmin, json } from "../lib/store.js";
export async function onRequest({ request }) {
  if (request.method === "GET") {
    if (!await isAdmin(request)) return json({ error: "Tidak diizinkan." }, 401);
    const data = await readJSON("feedback/latest.json", []);
    return json({ items: Array.isArray(data) ? data.slice(-100) : [] });
  }
  if (request.method !== "POST") return json({ error: "Method tidak diizinkan." }, 405);
  let body; try { body = await request.json(); } catch { return json({ error: "JSON tidak valid." }, 400); }
  if (typeof body.messageId !== "string" || body.messageId.length > 80 || !["up", "down"].includes(body.rating)) return json({ error: "Feedback tidak valid." }, 400);
  const items = await readJSON("feedback/latest.json", []);
  items.push({ messageId: body.messageId, rating: body.rating, createdAt: Date.now() });
  await writeJSON("feedback/latest.json", items.slice(-100));
  return json({ ok: true });
}
