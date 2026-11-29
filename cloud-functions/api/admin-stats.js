import { getDailyStats, isAdmin, json } from "../lib/store.js";
export async function onRequest({ request }) {
  if (request.method !== "GET") return json({ error: "Method tidak diizinkan." }, 405);
  if (!await isAdmin(request)) return json({ error: "Tidak diizinkan." }, 401);
  const days = await getDailyStats(7);
  const totals = days.reduce((a, d) => ({ visits: a.visits + Number(d.visits || 0), chats: a.chats + Number(d.chats || 0), searches: a.searches + Number(d.searches || 0), tokens: a.tokens + Number(d.tokens || 0), errors: a.errors + Number(d.errors || 0) }), { visits: 0, chats: 0, searches: 0, tokens: 0, errors: 0 });
  return json({ days, totals, note: "Statistik global berbasis event server; angka dapat sedikit tertinggal saat request bersamaan." });
}
