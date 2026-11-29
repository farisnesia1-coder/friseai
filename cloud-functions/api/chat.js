import { getConfig, allowRate, getClientAddress, hashText, incrementDaily, json } from "../lib/store.js";

export async function onRequest({ request, env }) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" } });
  if (request.method !== "POST") return json({ error: { message: "Method tidak diizinkan." } }, 405);
  if (!env.ENRAI_API_KEY) return json({ error: { message: "Environment Variable ENRAI_API_KEY belum diatur." } }, 500);

  const config = await getConfig();
  if (config.maintenance === true) return json({ error: { message: config.maintenanceMessage || "FRISS AI sedang maintenance." }, maintenance: true }, 503);

  const address = await hashText(getClientAddress(request));
  if (!await allowRate(`limits/chat_${address}.json`, 12, 60_000)) {
    return json({ error: { message: "Terlalu banyak pesan dalam satu menit. Tunggu sebentar lalu coba lagi." } }, 429);
  }
  if (!await allowRate("limits/global_chat.json", 18, 60_000)) {
    return json({ error: { message: "FRISS AI sedang ramai. Coba lagi sebentar." } }, 429);
  }

  let raw;
  try { raw = await request.text(); } catch { return json({ error: { message: "Request tidak dapat dibaca." } }, 400); }
  if (raw.length > 5_500_000) return json({ error: { message: "Request terlalu besar. Maksimal sekitar 5 MB." } }, 413);
  let payload;
  try { payload = JSON.parse(raw); } catch { return json({ error: { message: "Body JSON tidak valid." } }, 400); }
  if (!Array.isArray(payload?.messages) || payload.messages.length === 0 || payload.messages.length > 100) {
    return json({ error: { message: "Jumlah pesan tidak valid (1–100 pesan)." } }, 400);
  }

  let totalText = 0;
  const safeMessages = [];
  for (const message of payload.messages.slice(-40)) {
    if (!message || !["user", "assistant", "system"].includes(message.role)) return json({ error: { message: "Role pesan tidak valid." } }, 400);
    if (message.role === "system") continue;
    if (typeof message.content === "string") {
      totalText += message.content.length;
      if (message.content.length > 18_000) return json({ error: { message: "Satu pesan terlalu panjang." } }, 413);
    } else if (Array.isArray(message.content)) {
      for (const part of message.content) {
        if (part?.type === "text" && typeof part.text === "string") totalText += part.text.length;
        if (part?.type === "image_url") {
          const imageUrl = part.image_url?.url;
          if (typeof imageUrl !== "string" || !/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(imageUrl) || imageUrl.length > 4_200_000) {
            return json({ error: { message: "Format gambar tidak valid atau ukuran gambar terlalu besar." } }, 400);
          }
        }
      }
    } else return json({ error: { message: "Format isi pesan tidak valid." } }, 400);
    safeMessages.push({ role: message.role, content: message.content });
  }
  if (totalText > 65_000) return json({ error: { message: "Riwayat percakapan terlalu panjang. Mulai chat baru." } }, 413);

  let systemPrompt = config.systemPrompt || "Namamu FRISS AI. Jawab dengan ramah dan jelas.";
  if (payload.mode === "coding") {
    systemPrompt += "\\n\\nMODE CODING ASSISTANT AKTIF\\n- Bantu pengguna memahami, merancang, menulis, meninjau, dan memperbaiki kode secara akurat.\\n- Berikan solusi lengkap yang bisa dijalankan bila diminta, sertakan nama file dan langkah penerapan yang relevan.\\n- Jelaskan penyebab error berdasarkan bukti yang tersedia; jangan mengarang hasil eksekusi atau mengaku sudah menguji kode.\\n- Perhatikan keamanan, validasi input, privasi, dan kompatibilitas perangkat.\\n- Jangan mengubah kebutuhan atau struktur proyek yang sudah ada tanpa alasan; tanyakan hanya jika informasi penting memang kurang.";
  }
  if (payload.mode === "context") {
    systemPrompt += "\\n\\nMODE CONTEXT INTELLIGENCE AKTIF\\n- Gunakan percakapan yang tersedia sebagai konteks utama dan jaga kesinambungan topik.\\n- Perhatikan keputusan, istilah, batasan, dan detail yang sudah disebutkan dalam percakapan ini.\\n- Jika konteks tidak tersedia atau tidak jelas, akui dan minta klarifikasi singkat.\\n- Jangan mengaku memiliki ingatan permanen atau menyimpan data pribadi di luar percakapan.";
  }
  const messages = [{ role: "system", content: systemPrompt }, ...safeMessages];
  const candidates = [...new Set([config.model || "Chatgpt", config.fallbackModel].filter(Boolean))];
  let lastResponse = null;
  let lastError = null;
  for (let index = 0; index < candidates.length; index++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 50_000);
    try {
      const upstream = await fetch("https://enrai.web.id/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${env.ENRAI_API_KEY}`, "Content-Type": "application/json", Accept: "text/event-stream, application/json" },
        body: JSON.stringify({ model: candidates[index], messages, temperature: 0.7, stream: true }),
        signal: controller.signal
      });
      if (upstream.ok) {
        const type = upstream.headers.get("content-type") || "";
        if (type.includes("text/event-stream") && upstream.body) {
          try { await incrementDaily("chats"); } catch {}
          return new Response(upstream.body, { status: 200, headers: { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no", "Access-Control-Allow-Origin": "*" } });
        }
        const body = await upstream.text();
        try {
          const parsed = JSON.parse(body);
          const used = Number(parsed?.usage?.total_tokens || 0);
          await incrementDaily("chats");
          if (used) await incrementDaily("tokens", used);
        } catch { try { await incrementDaily("chats"); } catch {} }
        return new Response(body, { status: upstream.status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*" } });
      }
      const body = await upstream.text();
      lastResponse = { body, status: upstream.status };
      if ([400, 401, 403, 413].includes(upstream.status)) break;
    } catch (e) {
      lastError = e;
    } finally { clearTimeout(timeout); }
  }
  try { await incrementDaily("errors"); } catch {}
  if (lastResponse) return new Response(lastResponse.body, { status: lastResponse.status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*" } });
  const message = lastError?.name === "AbortError" ? "Permintaan AI terlalu lama. Coba lagi." : "Model utama dan cadangan tidak dapat dihubungi.";
  return json({ error: { message } }, 502);
}
