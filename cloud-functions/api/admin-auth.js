import { allowRate, getClientAddress, hashText, writeJSON, removeKey, json } from "../lib/store.js";

const cookieName = "friss_admin";
const clearCookie = \`\${cookieName}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0\`;

export async function onRequest({ request, env }) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204 });
  if (request.method === "DELETE") {
    const cookie = request.headers.get("Cookie") || "";
    const match = cookie.match(/(?:^|;\s*)friss_admin=([a-f0-9]{48,80})(?:;|$)/);
    if (match) await removeKey(\`sessions/\${match[1]}.json\`);
    return json({ ok: true }, 200, { "Set-Cookie": clearCookie });
  }
  if (request.method !== "POST") return json({ error: "Method tidak diizinkan." }, 405);
  if (!env.ADMIN_PASSWORD) return json({ error: "ADMIN_PASSWORD belum diatur." }, 503);
  const address = await hashText(getClientAddress(request));
  if (!await allowRate(\`limits/login_\${address}.json\`, 5, 10 * 60 * 1000)) {
    return json({ error: "Terlalu banyak percobaan login. Coba lagi 10 menit." }, 429);
  }
  let body;
  try { body = await request.json(); } catch { return json({ error: "JSON tidak valid." }, 400); }
  if (typeof body.password !== "string" || body.password.length > 256 || body.password !== env.ADMIN_PASSWORD) {
    return json({ error: "Password admin salah." }, 401);
  }
  const token = crypto.randomUUID().replaceAll("-", "") + crypto.randomUUID().replaceAll("-", "").slice(0, 16);
  const expiresAt = Date.now() + 12 * 60 * 60 * 1000;
  await writeJSON(\`sessions/\${token}.json\`, { expiresAt, createdAt: Date.now() });
  return json({ ok: true, expiresAt }, 200, {
    "Set-Cookie": \`\${cookieName}=\${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=43200\`
  });
}
