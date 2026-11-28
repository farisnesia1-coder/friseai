import { readJSON, writeJSON, isAdmin, json } from "../lib/store.js";
export async function onRequest({ request, env }) {
  if (request.method !== "GET") return json({ error: "Method tidak diizinkan." }, 405);
  if (!await isAdmin(request)) return json({ error: "Tidak diizinkan." }, 401);
  if (!env.ENRAI_API_KEY) return json({ error: "ENRAI_API_KEY belum diatur." }, 503);
  const cached = await readJSON("cache/enrai-models.json");
  if (cached && cached.expiresAt > Date.now() && Array.isArray(cached.models)) return json({ models: cached.models, cached: true });
  try {
    const response = await fetch("https://enrai.web.id/v1/models", {
      headers: { Authorization: `Bearer ${env.ENRAI_API_KEY}`, Accept: "application/json" }
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) return json({ error: body?.error?.message || "Tidak dapat mengambil daftar model Enrai." }, response.status);
    const rows = Array.isArray(body) ? body : Array.isArray(body.data) ? body.data : Array.isArray(body.models) ? body.models : [];
    const models = [...new Set(rows.map(item => typeof item === "string" ? item : item?.id || item?.name).filter(x => typeof x === "string" && x.length > 0 && x.length <= 80))];
    if (!models.length) return json({ error: "Enrai tidak mengembalikan daftar model yang valid." }, 502);
    await writeJSON("cache/enrai-models.json", { models, expiresAt: Date.now() + 5 * 60 * 1000 });
    return json({ models, cached: false });
  } catch {
    return json({ error: "Gagal menghubungi daftar model Enrai." }, 502);
  }
}
