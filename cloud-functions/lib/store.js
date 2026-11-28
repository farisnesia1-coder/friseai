import { getStore } from "@edgeone/pages-blob";

const store = getStore({ name: "friss-ai-data", consistency: "strong" });

export async function readJSON(key, fallback = null) {
  try {
    const value = await store.get(key, { type: "json", consistency: "strong" });
    return value == null ? fallback : value;
  } catch {
    return fallback;
  }
}
export async function writeJSON(key, value) {
  await store.setJSON(key, value);
}
export async function removeKey(key) {
  await store.delete(key);
}
export async function incrementDaily(field, amount = 1) {
  const day = new Date().toISOString().slice(0, 10);
  const key = \`stats/\${day}.json\`;
  const data = await readJSON(key, { day, visits: 0, chats: 0, searches: 0, updatedAt: Date.now() });
  data[field] = Math.max(0, Number(data[field] || 0) + amount);
  data.updatedAt = Date.now();
  await writeJSON(key, data);
  return data;
}
export async function getDailyStats(days = 7) {
  const rows = [];
  for (let i = 0; i < days; i++) {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - i);
    const day = d.toISOString().slice(0, 10);
    rows.push(await readJSON(\`stats/\${day}.json\`, { day, visits: 0, chats: 0, searches: 0 }));
  }
  return rows.reverse();
}
export async function hashText(value) {
  const bytes = new TextEncoder().encode(String(value));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map(x => x.toString(16).padStart(2, "0")).join("");
}
export async function allowRate(key, limit, windowMs) {
  const now = Date.now();
  const record = await readJSON(key, { start: now, count: 0 });
  if (now - record.start >= windowMs) {
    record.start = now;
    record.count = 0;
  }
  if (record.count >= limit) return false;
  record.count++;
  await writeJSON(key, record);
  return true;
}
export function getClientAddress(request) {
  return request.headers.get("cf-connecting-ip")
    || request.headers.get("x-real-ip")
    || (request.headers.get("x-forwarded-for") || "").split(",")[0].trim()
    || "unknown";
}
export async function getConfig() {
  return await readJSON("config/global.json", {
    model: "Chatgpt",
    systemPrompt: "Namamu FRISS AI. Jawab dengan bahasa yang digunakan pengguna, ramah, jelas, dan membantu. Gunakan gaya santai gua/lu jika pengguna memakai bahasa Indonesia informal. Jika ditanya siapa kamu atau siapa pembuatmu, jawab persis: asisten friss, di buat oleh friss.",
    announcement: "",
    maintenance: false,
    maintenanceMessage: "FRISS AI sedang dalam pemeliharaan. Coba lagi beberapa saat."
  });
}
export async function isAdmin(request) {
  const cookie = request.headers.get("Cookie") || "";
  const match = cookie.match(/(?:^|;\s*)friss_admin=([a-f0-9]{48,80})(?:;|$)/);
  if (!match) return false;
  const session = await readJSON(\`sessions/\${match[1]}.json\`);
  if (!session || session.expiresAt < Date.now()) return false;
  return true;
}
export function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extraHeaders }
  });
}
