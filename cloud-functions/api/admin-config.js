import { getConfig, writeJSON, isAdmin, json } from "../lib/store.js";
export async function onRequest({ request }) {
  if (!await isAdmin(request)) return json({ error: "Sesi admin tidak valid. Silakan login ulang." }, 401);
  if (request.method === "GET") return json({ config: await getConfig() });
  if (request.method !== "PUT") return json({ error: "Method tidak diizinkan." }, 405);
  let body;
  try { body = await request.json(); } catch { return json({ error: "JSON tidak valid." }, 400); }
  const model = typeof body.model === "string" ? body.model.trim() : "";
  const fallbackModel = typeof body.fallbackModel === "string" ? body.fallbackModel.trim() : "";
  const systemPrompt = typeof body.systemPrompt === "string" ? body.systemPrompt.trim() : "";
  const announcement = typeof body.announcement === "string" ? body.announcement.trim() : "";
  const maintenanceMessage = typeof body.maintenanceMessage === "string" ? body.maintenanceMessage.trim() : "";
  if (!model || model.length > 80) return json({ error: "Nama model wajib diisi (maksimal 80 karakter)." }, 400);
  if (fallbackModel.length > 80) return json({ error: "Nama model cadangan terlalu panjang." }, 400);
  if (!systemPrompt || systemPrompt.length > 6000) return json({ error: "System prompt wajib diisi (maksimal 6.000 karakter)." }, 400);
  if (announcement.length > 500 || maintenanceMessage.length > 300) return json({ error: "Pengumuman maksimal 500 karakter dan pesan maintenance 300 karakter." }, 400);
  const previous = await getConfig();
  const promptHistory = Array.isArray(previous.promptHistory) ? previous.promptHistory.slice(0, 9) : [];
  if (previous.systemPrompt && previous.systemPrompt !== systemPrompt) promptHistory.unshift({ prompt: previous.systemPrompt, savedAt: Date.now() });
  const config = { model, fallbackModel: fallbackModel === model ? "" : fallbackModel, systemPrompt, promptHistory, announcement, maintenance: body.maintenance === true, maintenanceMessage: maintenanceMessage || "FRISS AI sedang dalam pemeliharaan. Coba lagi beberapa saat.", updatedAt: Date.now() };
  await writeJSON("config/global.json", config);
  return json({ ok: true, config });
}
