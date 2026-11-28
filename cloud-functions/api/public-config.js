import { getConfig, incrementDaily, json } from "../lib/store.js";
export async function onRequest({ request }) {
  if (request.method !== "GET") return json({ error: "Method tidak diizinkan." }, 405);
  const config = await getConfig();
  try { await incrementDaily("visits"); } catch {}
  return json({
    announcement: config.announcement || "",
    maintenance: config.maintenance === true,
    maintenanceMessage: config.maintenanceMessage || "",
    model: config.model || "Chatgpt"
  });
}
