import { getConfig, isAdmin, json } from "../lib/store.js";
export async function onRequest({ request, env }) {
  if (request.method !== "GET") return json({ error: "Method tidak diizinkan." }, 405);
  if (!await isAdmin(request)) return json({ error: "Tidak diizinkan." }, 401);
  const config = await getConfig();
  return json({ apiKeyConfigured: !!env.ENRAI_API_KEY, adminPasswordConfigured: !!env.ADMIN_PASSWORD, model: config.model, maintenance: config.maintenance, storage: "EdgeOne Blob" });
}
