import { incrementDaily, allowRate, getClientAddress, hashText, json } from "../lib/store.js";
function decode(value) {
  return value.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}
export async function onRequest({ request }) {
  if (request.method !== "GET") return json({ error: "Method tidak diizinkan." }, 405);
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") || "").trim().slice(0, 180);
  if (q.length < 2) return json({ error: "Masukkan kata kunci pencarian." }, 400);
  const ip = await hashText(getClientAddress(request));
  if (!await allowRate(\`limits/search_\${ip}.json\`, 10, 60_000)) return json({ error: "Batas pencarian tercapai. Coba sebentar lagi." }, 429);
  try {
    const response = await fetch("https://html.duckduckgo.com/html/?q=" + encodeURIComponent(q), { headers: { "User-Agent": "Mozilla/5.0 (compatible; FRISSAI/1.0)", "Accept": "text/html" } });
    if (!response.ok) throw new Error("Layanan pencarian tidak merespons.");
    const html = await response.text();
    const results = [];
    const blocks = html.match(/<div class="result[^>]*>[\s\S]*?<\/div>\s*<\/div>/g) || [];
    for (const block of blocks) {
      const link = block.match(/<a[^>]*class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
      if (!link) continue;
      let target = decode(link[1]);
      const redirect = target.match(/[?&]uddg=([^&]+)/);
      if (redirect) { try { target = decodeURIComponent(redirect[1]); } catch {} }
      if (!/^https?:\/\//i.test(target)) continue;
      const snippetMatch = block.match(/class="result__snippet"[^>]*>([\s\S]*?)<\/div>/i);
      const title = decode(link[2].replace(/<[^>]+>/g, "").replace(/\s+/g, " ")).trim();
      const snippet = decode((snippetMatch?.[1] || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ")).trim();
      if (title && results.length < 6) results.push({ title, url: target, snippet });
    }
    try { await incrementDaily("searches"); } catch {}
    return json({ query: q, results, message: results.length ? "" : "Tidak ada hasil yang bisa dibaca. Coba kata kunci lain." });
  } catch (error) {
    return json({ error: "Pencarian web gagal: " + (error?.message || "unknown error") }, 502);
  }
}
