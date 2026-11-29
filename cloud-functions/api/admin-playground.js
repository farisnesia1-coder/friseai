import { isAdmin, json, allowRate, getClientAddress, hashText } from "../lib/store.js";

export async function onRequest({ request, env }) {
  if (request.method !== "POST") return json({ error: "Method tidak diizinkan." }, 405);
  if (!await isAdmin(request)) return json({ error: "Sesi admin tidak valid." }, 401);
  if (!env.ENRAI_API_KEY) return json({ error: "ENRAI_API_KEY belum diatur." }, 500);
  const ip = await hashText(getClientAddress(request));
  if (!await allowRate(`limits/playground_${ip}.json`, 10, 60_000)) return json({ error: "Batas uji coba tercapai. Tunggu satu menit." }, 429);
  let body;
  try { body = await request.json(); } catch { return json({ error: "JSON tidak valid." }, 400); }
  const model = typeof body.model === "string" ? body.model.trim() : "";
  const systemPrompt = typeof body.systemPrompt === "string" ? body.systemPrompt.trim() : "";
  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  if (!model || model.length > 80 || !systemPrompt || systemPrompt.length > 6000 || !prompt || prompt.length > 8000) {
    return json({ error: "Model, system prompt, atau pesan uji tidak valid." }, 400);
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 35_000);
  try {
    const upstream = await fetch("https://enrai.web.id/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.ENRAI_API_KEY}`, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ model, messages: [{ role: "system", content: systemPrompt }, { role: "user", content: prompt }], temperature: 0.7 }),
      signal: controller.signal
    });
    const raw = await upstream.text();
    let data;
    try { data = JSON.parse(raw); } catch { data = { error: { message: raw.slice(0, 500) } }; }
    if (!upstream.ok) return json({ error: data?.error?.message || data?.error || "Model menolak permintaan." }, upstream.status);
    return json({ ok: true, model, answer: data?.choices?.[0]?.message?.content || "Model tidak mengembalikan teks.", usage: data?.usage || null });
  } catch (error) {
    return json({ error: error?.name === "AbortError" ? "Uji coba melewati batas waktu 35 detik." : "Tidak dapat menghubungi Enrai." }, 502);
  } finally { clearTimeout(timeout); }
}
