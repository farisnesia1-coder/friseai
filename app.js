/* FRISS AI V2 — Chat History + Smart Chat
   Replace the existing app.js with this file. Existing index.html and backend stay unchanged. */
const $ = (s) => document.querySelector(s);
const messagesEl = $('#messages');
const promptBox = $('#prompt');
const fileInput = $('#fileInput');
const STORAGE_KEY = 'frissChatsV2';
const MAX_CHATS = 40;
const MAX_MESSAGES = 100;

let selectedFile = null;
let chats = loadChats();
let activeChatId = chats[0]?.id || null;
let activeController = null;
let isGenerating = false;
let pendingRegenerate = false;

function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function loadChats() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(value) ? value.filter(x => x && x.id && Array.isArray(x.messages)) : [];
  } catch { return []; }
}
function saveChats() {
  try {
    chats = chats.slice(0, MAX_CHATS);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(chats));
  } catch { toast('Penyimpanan penuh. Hapus beberapa chat lama.'); }
}
function currentChat() { return chats.find(c => c.id === activeChatId); }
function defaultPrompt() {
  return 'Namamu FRISS AI. Jawab dengan bahasa yang digunakan pengguna, ramah, jelas, dan membantu.';
}
function toast(text) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 2300);
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function renderRichText(target, value) {
  const source = String(value || '');
  target.innerHTML = '';
  let cursor = 0;
  while (cursor < source.length) {
    const open = source.indexOf('```', cursor);
    if (open < 0) { const span = document.createElement('span'); span.textContent = source.slice(cursor); target.append(span); break; }
    if (open > cursor) { const span = document.createElement('span'); span.textContent = source.slice(cursor, open); target.append(span); }
    const lineEnd = source.indexOf('\n', open + 3);
    const close = lineEnd < 0 ? -1 : source.indexOf('```', lineEnd + 1);
    if (lineEnd < 0 || close < 0) { const span = document.createElement('span'); span.textContent = source.slice(open); target.append(span); break; }
    const language = source.slice(open + 3, lineEnd).trim() || 'code';
    const code = source.slice(lineEnd + 1, close).replace(/\n$/, '');
    const block = document.createElement('div'); block.className = 'friss-code-block';
    const head = document.createElement('div'); head.className = 'friss-code-head';
    const lang = document.createElement('span'); lang.textContent = language;
    const copy = document.createElement('button'); copy.type = 'button'; copy.className = 'friss-code-copy'; copy.textContent = 'Salin';
    copy.onclick = () => copyText(code);
    head.append(lang, copy);
    const pre = document.createElement('pre'); const codeEl = document.createElement('code'); codeEl.textContent = code; pre.append(codeEl);
    block.append(head, pre); target.append(block);
    cursor = close + 3;
  }
}
function formatTime(value) {
  return new Date(value || Date.now()).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}
function speakAnswer(text) {
  if (!('speechSynthesis' in window)) return toast('Voice output belum didukung browser ini.');
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(String(text || '').slice(0, 12000));
  utterance.lang = 'id-ID'; utterance.rate = 1; utterance.pitch = 1;
  window.speechSynthesis.speak(utterance);
}
window.frissSpeak = speakAnswer;

// Add the V2 history drawer and action styling without changing the original visual identity.
const style = document.createElement('style');
style.textContent = `
.v2-toolbar{display:flex;gap:7px;align-items:center;flex-wrap:wrap}
.v2-history-btn,.v2-action,.v2-close,.v2-item-btn{border:2px solid var(--ink);background:#fff;border-radius:10px;padding:7px 10px;font-weight:700;font-size:11px;box-shadow:2px 2px 0 var(--ink)}
.v2-history-btn{background:var(--blue)}
.v2-drawer{position:fixed;inset:0;z-index:40;background:#17171766;display:none;justify-content:flex-end}
.v2-drawer.open{display:flex}
.v2-panel{width:min(360px,88vw);height:100%;background:var(--paper);border-left:3px solid var(--ink);padding:16px;display:flex;flex-direction:column;gap:12px;box-shadow:-7px 0 0 #17171722}
.v2-panel-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.v2-panel h3{margin:0;font-size:20px}
.v2-search{width:100%;border:2px solid var(--ink);border-radius:10px;padding:10px;background:#fff;font:13px 'Space Grotesk'}
.v2-chat-list{overflow:auto;display:flex;flex-direction:column;gap:8px}
.v2-chat-item{display:flex;align-items:center;gap:6px;border:2px solid var(--ink);border-radius:12px;padding:8px;background:#fff;box-shadow:2px 2px 0 var(--ink)}
.v2-chat-item.active{background:var(--yellow)}
.v2-chat-open{flex:1;min-width:0;border:0;background:transparent;text-align:left;padding:2px;font:600 12px 'Space Grotesk';overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.v2-chat-date{display:block;font:9px 'DM Mono';opacity:.65;margin-top:3px}
.v2-item-btn{padding:5px 7px;box-shadow:none}
.msg-actions{display:flex;gap:5px;flex-wrap:wrap;margin:6px 2px 0}
.friss-code-block{margin:10px 0;border:2px solid var(--ink);border-radius:12px;overflow:hidden;background:#171717;color:#f5f5f5;white-space:normal}
.friss-code-head{display:flex;align-items:center;justify-content:space-between;padding:6px 9px;background:#303030;color:#eee;font:10px 'DM Mono';text-transform:uppercase}
.friss-code-copy{border:1px solid #ddd;border-radius:7px;padding:4px 9px;background:var(--mint);color:#171717;font:700 10px 'Space Grotesk'}
.friss-code-block pre{margin:0;padding:12px;overflow:auto;white-space:pre;max-width:100%;font:12px/1.55 'DM Mono',monospace}
.friss-code-block code{font:inherit;color:inherit}
.v2-action{padding:5px 8px;font-size:10px;box-shadow:2px 2px 0 var(--ink)}
.v2-action.edit{background:var(--yellow)}.v2-action.regen{background:var(--mint)}
.v2-stop{background:var(--pink)!important}
.v2-empty{font-size:12px;opacity:.65;text-align:center;padding:25px 10px}
@media(max-width:650px){.chathead{align-items:flex-start}.v2-toolbar{justify-content:flex-end}.v2-history-btn{padding:7px 8px}}
`;
document.head.append(style);

// Drawer markup.
const drawer = document.createElement('div');
drawer.className = 'v2-drawer';
drawer.innerHTML = `<aside class="v2-panel" role="dialog" aria-label="Riwayat chat">
  <div class="v2-panel-head"><h3>Riwayat Chat</h3><button class="v2-close" id="v2Close">Tutup ✕</button></div>
  <input class="v2-search" id="v2Search" placeholder="Cari percakapan..." autocomplete="off">
  <button class="v2-history-btn" id="v2New">＋ Buat chat baru</button>
  <div class="v2-chat-list" id="v2ChatList"></div>
  <small style="font:10px 'DM Mono';opacity:.65">TERSIMPAN DI BROWSER INI · LOKAL</small>
</aside>`;
document.body.append(drawer);

const chatHead = $('.chathead');
const headActions = $('.head-actions');
if (headActions) {
  const oldNew = $('#newChat');
  if (oldNew) oldNew.textContent = '＋ New chat';
  const historyBtn = document.createElement('button');
  historyBtn.className = 'v2-history-btn';
  historyBtn.id = 'v2History';
  historyBtn.textContent = '☰ History';
  headActions.insertBefore(historyBtn, oldNew);
}

function openHistory() { drawer.classList.add('open'); renderChatList(); $('#v2Search').focus(); }
function closeHistory() { drawer.classList.remove('open'); }
$('#v2History')?.addEventListener('click', openHistory);
$('#v2Close').onclick = closeHistory;
drawer.addEventListener('click', e => { if (e.target === drawer) closeHistory(); });
$('#v2Search').addEventListener('input', renderChatList);
$('#v2New').onclick = () => { createNewChat(); closeHistory(); };

function renderChatList() {
  const list = $('#v2ChatList');
  const query = ($('#v2Search').value || '').toLowerCase();
  const filtered = chats.filter(c => (c.title || 'Percakapan baru').toLowerCase().includes(query) || c.messages.some(m => (m.text || '').toLowerCase().includes(query)));
  list.innerHTML = '';
  if (!filtered.length) { list.innerHTML = `<div class="v2-empty">${chats.length ? 'Tidak ada hasil pencarian.' : 'Belum ada riwayat chat.'}</div>`; return; }
  filtered.forEach(chat => {
    const item = document.createElement('div');
    item.className = 'v2-chat-item' + (chat.id === activeChatId ? ' active' : '');
    const open = document.createElement('button');
    open.className = 'v2-chat-open';
    open.innerHTML = `${escapeHtml(chat.title || 'Percakapan baru')}<span class="v2-chat-date">${formatTime(chat.updatedAt)}</span>`;
    open.onclick = () => { activeChatId = chat.id; renderMessages(); closeHistory(); };
    const rename = document.createElement('button'); rename.className = 'v2-item-btn'; rename.textContent = '✎'; rename.title = 'Ubah nama';
    rename.onclick = () => { const next = prompt('Nama percakapan:', chat.title || 'Percakapan baru'); if (next && next.trim()) { chat.title = next.trim().slice(0, 60); saveChats(); renderChatList(); } };
    const del = document.createElement('button'); del.className = 'v2-item-btn'; del.textContent = '×'; del.title = 'Hapus chat';
    del.onclick = () => { if (!confirm('Hapus percakapan ini?')) return; chats = chats.filter(c => c.id !== chat.id); if (activeChatId === chat.id) activeChatId = chats[0]?.id || null; saveChats(); renderChatList(); renderMessages(); };
    item.append(open, rename, del); list.append(item);
  });
}

function createNewChat() {
  if (isGenerating) stopGeneration();
  const chat = { id: uid(), title: 'Percakapan baru', createdAt: Date.now(), updatedAt: Date.now(), messages: [] };
  chats.unshift(chat); activeChatId = chat.id; saveChats(); renderMessages(); clearPhoto(); promptBox.value = '';
}
$('#newChat').onclick = createNewChat;

function ensureChat() {
  let chat = currentChat();
  if (!chat) { chat = { id: uid(), title: 'Percakapan baru', createdAt: Date.now(), updatedAt: Date.now(), messages: [] }; chats.unshift(chat); activeChatId = chat.id; }
  return chat;
}
function addRecord(role, text, imageName = '') {
  const chat = ensureChat();
  const record = { id: uid(), role, text: String(text ?? ''), imageName, time: Date.now() };
  chat.messages.push(record);
  if (chat.messages.length > MAX_MESSAGES) chat.messages = chat.messages.slice(-MAX_MESSAGES);
  if (chat.messages.filter(m => m.role === 'user').length === 1) chat.title = (text || imageName || 'Percakapan baru').slice(0, 42);
  chat.updatedAt = Date.now(); saveChats();
  renderMessages();
  return record;
}
function renderMessages() {
  messagesEl.innerHTML = '';
  const chat = currentChat();
  if (!chat || !chat.messages.length) {
    messagesEl.innerHTML = `<div class="msg ai"><div class="bubble">Halo! 👋 Gue FRISS AI. Ada yang bisa gue bantu hari ini?</div><div class="meta">FRISS AI · NOW</div></div>`;
  } else {
    chat.messages.forEach((m, index) => {
      const wrap = document.createElement('div'); wrap.className = 'msg ' + (m.role === 'user' ? 'user' : 'ai');
      if (m.imageName) { const label = document.createElement('div'); label.className = 'meta'; label.textContent = 'GAMBAR: ' + m.imageName; wrap.append(label); }
      const bubble = document.createElement('div'); bubble.className = 'bubble';
      if (m.role === 'assistant') renderRichText(bubble, m.text); else bubble.textContent = m.text;
      wrap.append(bubble);
      const meta = document.createElement('div'); meta.className = 'meta'; meta.textContent = (m.role === 'user' ? 'YOU' : 'FRISS AI') + ' · ' + formatTime(m.time); wrap.append(meta);
      const actions = document.createElement('div'); actions.className = 'msg-actions';
      if (m.role === 'user') {
        const edit = document.createElement('button'); edit.className = 'v2-action edit'; edit.textContent = 'Edit'; edit.onclick = () => editMessage(index); actions.append(edit);
      } else {
        const copy = document.createElement('button'); copy.className = 'v2-action'; copy.textContent = 'Copy'; copy.onclick = () => copyText(m.text); actions.append(copy);
        const speak = document.createElement('button'); speak.className = 'v2-action'; speak.textContent = '▶ Dengarkan'; speak.onclick = () => speakAnswer(m.text); actions.append(speak);
        const up = document.createElement('button'); up.className = 'v2-action'; up.textContent = '👍'; up.title = 'Jawaban membantu'; up.onclick = () => sendFeedback(m.id, 'up'); actions.append(up);
        const down = document.createElement('button'); down.className = 'v2-action'; down.textContent = '👎'; down.title = 'Jawaban kurang membantu'; down.onclick = () => sendFeedback(m.id, 'down'); actions.append(down);
        if (index === chat.messages.length - 1 || chat.messages.slice(index + 1).every(x => x.role !== 'user')) {
          const regen = document.createElement('button'); regen.className = 'v2-action regen'; regen.textContent = String(m.text || '').startsWith('Maaf, ada kendala:') ? '↻ Coba lagi' : '↻ Regenerate'; regen.onclick = () => regenerate(index); actions.append(regen);
        }
      }
      wrap.append(actions); messagesEl.append(wrap);
    });
  }
  messagesEl.scrollTop = messagesEl.scrollHeight;
  renderChatListIfOpen();
}
function renderChatListIfOpen() { if (drawer.classList.contains('open')) renderChatList(); }
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); toast('Jawaban disalin!'); }
  catch { const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); toast('Jawaban disalin!'); }
}
function editMessage(index) {
  const chat = currentChat(); const record = chat?.messages[index];
  if (!record || record.role !== 'user') return;
  promptBox.value = record.text; promptBox.focus();
  chat.messages = chat.messages.slice(0, index); chat.updatedAt = Date.now(); saveChats(); renderMessages();
  toast('Pesan siap diedit. Kirim ulang setelah selesai.');
}


async function sendFeedback(messageId, rating) {
  try {
    const response = await fetch('/api/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messageId, rating }) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'Gagal mengirim feedback.');
    toast('Makasih! Feedback terkirim.');
  } catch (error) { toast(error.message); }
}

function showTyping() {
  const el = document.createElement('div'); el.className = 'msg ai'; el.id = 'v2Typing';
  el.innerHTML = '<div class="bubble typing"><i></i><i></i><i></i></div><div class="meta">FRISS AI · MENGETIK</div>';
  messagesEl.append(el); messagesEl.scrollTop = messagesEl.scrollHeight; return el;
}
function setGenerating(value) {
  isGenerating = value;
  $('#sendBtn').disabled = value;
  $('#sendBtn').textContent = value ? 'PROSES…' : 'KIRIM ➤';
  let stop = $('#v2Stop');
  if (value && !stop) { stop = document.createElement('button'); stop.id = 'v2Stop'; stop.className = 'send v2-stop'; stop.textContent = 'STOP'; $('#sendBtn').after(stop); stop.onclick = stopGeneration; }
  if (!value) stop?.remove();
}
function stopGeneration() { if (activeController) { activeController.abort(); activeController = null; toast('Generasi dihentikan.'); } }

async function fileToDataUrl(file) {
  // Downscale large photos before sending them to the vision model.
  if (typeof createImageBitmap === 'function' && file.size > 1_200_000) {
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext('2d');
      context.fillStyle = '#fff'; context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close?.();
      return canvas.toDataURL('image/jpeg', 0.84);
    } catch {}
  }
  return new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(file); });
}
async function requestAI(chat, imageFile = null, userText = '', useWebSearch = false) {
  const typing = showTyping();
  setGenerating(true);
  activeController = new AbortController();
  try {
    const requestMessages = [{ role: 'system', content: defaultPrompt() }];
    chat.messages.forEach((m, i) => {
      // Image bytes are not persisted; retain the user's textual question in later context.
      requestMessages.push({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.text || (m.imageName ? '[gambar pernah dilampirkan]' : '') });
    });
    if (imageFile) {
      const dataUrl = await fileToDataUrl(imageFile);
      requestMessages[requestMessages.length - 1].content = [
        { type: 'text', text: userText || 'Tolong analisis gambar ini.' },
        { type: 'image_url', image_url: { url: dataUrl } }
      ];
    }
    if (useWebSearch && userText) {
      const researchMode = window.frissResearchModeEnabled === true;
      const queries = researchMode
        ? [userText, userText + ' penjelasan dan fakta utama', userText + ' sumber resmi dan perkembangan terbaru']
        : [userText];
      const searchRows = await Promise.all(queries.map(async query => {
        const r = await fetch('/api/search?q=' + encodeURIComponent(query), { signal: activeController.signal });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || 'Pencarian web gagal.');
        return d.results || [];
      }));
      const unique = [];
      for (const row of searchRows) for (const item of row) if (item.url && !unique.some(x => x.url === item.url)) unique.push(item);
      const sources = unique.slice(0, 15).map((item, i) => '[' + (i + 1) + '] ' + item.title + '\n' + item.url + '\n' + (item.snippet || '')).join('\n\n');
      const last = requestMessages[requestMessages.length - 1];
      const instruction = researchMode
        ? 'MODE DEEP RESEARCH: bandingkan sumber, kelompokkan temuan, jelaskan hal yang belum pasti, dan sertakan daftar sumber berdasarkan URL. Jangan mengklaim telah membaca isi halaman penuh jika hanya tersedia cuplikan pencarian.'
        : 'Gunakan hasil pencarian sebagai sumber dan jangan mengarang isi halaman.';
      const context = '\n\n' + instruction + '\nHASIL PENCARIAN WEB:\n' + (sources || 'Tidak ada hasil pencarian yang ditemukan.');
      if (Array.isArray(last.content)) last.content.push({ type: 'text', text: context });
      else last.content += context;
    }
    const response = await fetch('/api/chat', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: requestMessages, mode: window.frissCodingModeEnabled === true ? 'coding' : (window.frissContextModeEnabled === true ? 'context' : 'chat') }),
      signal: activeController.signal
    });
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData?.error?.message || 'HTTP ' + response.status);
    }
    let answerText = '';
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('text/event-stream') && response.body?.getReader) {
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      const extractContent = packet => {
        const choice = packet?.choices?.[0];
        let piece = choice?.delta?.content ?? choice?.message?.content ?? packet?.output_text ?? '';
        if (Array.isArray(piece)) piece = piece.map(part => typeof part === 'string' ? part : (part?.text || part?.content || '')).join('');
        return typeof piece === 'string' ? piece : '';
      };
      const consumeEvent = eventText => {
        const data = eventText.split(/\r?\n/)
          .filter(line => line.startsWith('data:'))
          .map(line => line.slice(5).trim())
          .join('\n');
        if (!data || data === '[DONE]') return;
        try {
          const packet = JSON.parse(data);
          const piece = extractContent(packet);
          if (piece) {
            answerText += piece;
            typing.querySelector('.bubble').textContent = answerText;
            messagesEl.scrollTop = messagesEl.scrollHeight;
          }
        } catch {}
      };
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split(/\r?\n\r?\n/);
        buffer = events.pop() || '';
        for (const eventText of events) consumeEvent(eventText);
      }
      buffer += decoder.decode();
      if (buffer.trim()) consumeEvent(buffer);
      // Some compatible gateways label the response as SSE but return one JSON object.
      if (!answerText.trim() && buffer.trim()) {
        try {
          const parsed = JSON.parse(buffer.trim());
          answerText = extractContent(parsed);
        } catch {}
      }
    } else {
      const data = await response.json().catch(() => ({}));
      const answer = data.choices?.[0]?.message?.content;
      if (answer) answerText = typeof answer === 'string' ? answer : JSON.stringify(answer);
    }
    if (!answerText.trim()) throw new Error('Respons AI kosong atau format tidak dikenali.');
    chat.messages.push({ id: uid(), role: 'assistant', text: answerText, time: Date.now() });
    chat.updatedAt = Date.now(); saveChats();
    typing.remove(); renderMessages();
  } catch (error) {
    typing.remove();
    if (error.name === 'AbortError') return;
    const msg = 'Maaf, ada kendala: ' + error.message;
    chat.messages.push({ id: uid(), role: 'assistant', text: msg, time: Date.now() });
    chat.updatedAt = Date.now(); saveChats(); renderMessages();
  } finally { activeController = null; setGenerating(false); }
}

async function send() {
  if (window.frissMaintenance === true) return toast('FRISS AI sedang maintenance.');
  if (isGenerating) return;
  const text = promptBox.value.trim();

  // Shortcut khusus untuk membuka dashboard admin.
  // Halaman admin tetap menggunakan sistem login yang sudah ada.
  if (!selectedFile && /^\/admin$/i.test(text)) {
    promptBox.value = '';
    window.location.assign('/admin.html');
    return;
  }

  if (!text && !selectedFile) return;
  const file = selectedFile;
  const useWebSearch = window.frissWebSearchEnabled === true;
  if (file && (!file.type.startsWith('image/') || file.size > 3 * 1024 * 1024)) {
    toast(file.size > 3 * 1024 * 1024 ? 'Ukuran foto maksimal 3 MB.' : 'Pilih file gambar.'); return;
  }
  const chat = ensureChat();
  const shownText = text || 'Tolong analisis gambar ini.';
  addRecord('user', shownText, file?.name || '');
  promptBox.value = ''; promptBox.style.height = 'auto'; clearPhoto();
  if (typeof window.setFrissSearchMode === 'function') window.setFrissSearchMode(false);
  await requestAI(chat, file, shownText, useWebSearch);
}
async function regenerate(index) {
  if (isGenerating) return;
  const chat = currentChat(); if (!chat) return;
  // Keep conversation through the selected assistant response's preceding user message.
  let userIndex = index - 1;
  while (userIndex >= 0 && chat.messages[userIndex].role !== 'user') userIndex--;
  if (userIndex < 0) return toast('Pesan pengguna tidak ditemukan.');
  chat.messages = chat.messages.slice(0, index); chat.updatedAt = Date.now(); saveChats(); renderMessages();
  await requestAI(chat);
}

function setPhoto(file) {
  if (!file) return;
  if (!file.type.startsWith('image/')) return toast('Pilih file gambar ya.');
  if (file.size > 3 * 1024 * 1024) return toast('Ukuran foto maksimal 3 MB.');
  selectedFile = file; $('#previewImg').src = URL.createObjectURL(file); $('#previewName').textContent = file.name; $('#preview').classList.add('show');
}
function clearPhoto() { selectedFile = null; $('#preview').classList.remove('show'); if (fileInput) fileInput.value = ''; }
$('#uploadBtn').onclick = () => fileInput.click();
$('.tool[data-action="upload"]')?.addEventListener('click', () => fileInput.click());
fileInput.onchange = () => setPhoto(fileInput.files[0]);
$('#removePhoto').onclick = clearPhoto;
document.querySelectorAll('.tool[data-prompt]').forEach(el => el.onclick = () => { promptBox.value = el.dataset.prompt; promptBox.focus(); $('#chatSection').scrollIntoView({ behavior: 'smooth' }); });
document.querySelectorAll('.suggestions button').forEach(el => el.onclick = () => { promptBox.value = el.textContent; send(); });
$('#sendBtn').onclick = send;
promptBox.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });
promptBox.addEventListener('input', () => { promptBox.style.height = 'auto'; promptBox.style.height = Math.min(promptBox.scrollHeight, 120) + 'px'; });

// Existing visual effects and global announcement.
window.addEventListener('load', () => setTimeout(() => $('#loader')?.classList.add('hide'), 900));
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); observer.unobserve(e.target); } }), { threshold: .12 });
  document.querySelectorAll('.reveal').forEach((el, i) => { el.style.transitionDelay = (i % 3) * 90 + 'ms'; observer.observe(el); });
} else document.querySelectorAll('.reveal').forEach(el => el.classList.add('visible'));
(async () => {
  let announcement = '';
  try {
    const r = await fetch('/api/public-config', { cache: 'no-store' });
    const d = await r.json();
    announcement = d.announcement || '';
    if (d.maintenance === true) {
      window.frissMaintenance = true;
      announcement = (d.maintenanceMessage || 'FRISS AI sedang dalam pemeliharaan.') + (announcement ? ' — ' + announcement : '');
      promptBox.disabled = true;
      promptBox.placeholder = 'FRISS AI sedang maintenance...';
      $('#sendBtn').disabled = true;
      $('#uploadBtn').disabled = true;
    }
  } catch {}
  if (announcement) {
    const dismissed = localStorage.getItem('frissDismissedAnnouncement');
    if (dismissed !== announcement) {
      $('#announcementText').textContent = announcement;
      $('#announcement').classList.add('show');
      $('#announcementClose').onclick = () => {
        localStorage.setItem('frissDismissedAnnouncement', announcement);
        $('#announcement').classList.remove('show');
      };
    }
  }
})();

// Restore the most recent chat on startup.
if (!activeChatId) createNewChat(); else renderMessages();
