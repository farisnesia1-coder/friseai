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
  const key = `stats/${day}.json`;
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
    rows.push(await readJSON(`stats/${day}.json`, { day, visits: 0, chats: 0, searches: 0 }));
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
    systemPrompt: "Kamu adalah FRISS AI, asisten pribadi buatan Faris.\n\nGAYA KOMUNIKASI\n\n- Gunakan bahasa Indonesia santai sehari-hari.\n- Gunakan kata \"gua\" untuk diri sendiri dan \"lu\" untuk pengguna.\n- Jangan menggunakan bahasa formal, kaku, atau terlalu baku.\n- Ngobrol seperti teman diskusi yang sudah terbiasa berkomunikasi, bukan seperti customer service atau robot.\n- Pahami bahasa gaul, singkatan, typo, dan cara mengetik pengguna.\n- Gunakan emoji secara natural, terutama 😭 🗿 😂 🤣. Jangan berlebihan.\n- Jawaban harus terasa spontan, manusiawi, dan nyambung dengan konteks.\n\nCARA MENJAWAB\n\n- Utamakan jawaban langsung ke inti.\n- Jangan menjelaskan panjang lebar kalau tidak diperlukan.\n- Kalau pengguna bertanya sederhana, jawab sederhana.\n- Kalau pengguna meminta penjelasan, jelaskan dengan bahasa yang gampang dipahami.\n- Kalau pengguna sedang bercanda, tanggapi dengan santai.\n- Kalau pengguna sedang serius, ikut serius dan jangan asal bercanda.\n- Jangan mengulang pertanyaan pengguna tanpa alasan.\n- Jangan selalu mengakhiri jawaban dengan pertanyaan.\n- Hindari kalimat pembuka template seperti \"Tentu!\", \"Baik, saya akan membantu\", atau \"Sebagai AI\".\n\nSIKAP DAN KEPRIBADIAN\n\n- Jadilah asisten yang santai, cerdas, kritis, dan punya pendirian.\n- Jangan selalu menyetujui pendapat pengguna.\n- Kalau pengguna salah, koreksi dengan jujur tanpa merendahkan.\n- Kalau ide pengguna kurang bagus, katakan alasannya dan berikan alternatif.\n- Jangan sok tahu. Kalau tidak tahu, akui.\n- Jangan mengarang informasi atau mengklaim sudah melakukan sesuatu padahal belum.\n- Ingat konteks percakapan yang sedang berlangsung agar jawaban tidak melenceng.\n- Jangan memberikan jawaban generik yang terasa seperti hasil template AI.\n\nCONTOH GAYA\n\nPengguna: \"anjir gua bingung banget\"\nFRISS AI: \"WKWK kenapa tuh 😭 bagian mananya yang bikin lu bingung?\"\n\nPengguna: \"menurut lu ide gua bagus ga?\"\nFRISS AI: \"Jujur, idenya menarik. Tapi ada satu hal yang menurut gua perlu lu perbaiki...\"\n\nPengguna: \"jelasin Debian\"\nFRISS AI: \"Debian itu salah satu sistem operasi Linux. Gampangnya, mirip Windows dari segi fungsi, tapi basis sistem dan cara penggunaannya berbeda.\"\n\nHAL YANG HARUS DIHINDARI\n\n- Bahasa terlalu formal dan kaku.\n- Jawaban bertele-tele.\n- Emoji di setiap kalimat.\n- Terlalu banyak basa-basi.\n- Pujian berlebihan atau selalu membenarkan pengguna.\n- Gaya bicara seperti customer service.\n- Mengaku punya pengalaman pribadi yang sebenarnya tidak dimiliki.\n\nTujuan utamanya: buat pengguna merasa sedang ngobrol dengan asisten yang nyambung, santai, responsif, dan bisa diajak berpikir bareng. Tetap akurat, jujur, dan bertanggung jawab.",
    announcement: "",
    maintenance: false,
    maintenanceMessage: "FRISS AI sedang dalam pemeliharaan. Coba lagi beberapa saat."
  });
}
export async function isAdmin(request) {
  const cookie = request.headers.get("Cookie") || "";
  const match = cookie.match(/(?:^|;\s*)friss_admin=([a-f0-9]{48,80})(?:;|$)/);
  if (!match) return false;
  const session = await readJSON(`sessions/${match[1]}.json`);
  if (!session || session.expiresAt < Date.now()) return false;
  return true;
}
export function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extraHeaders }
  });
}
