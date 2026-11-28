/* FRISS AI V3 enhancement layer */
(() => {
  const $ = s => document.querySelector(s);
  const messages = $('#messages'), composer = $('.composer'), promptBox = $('#prompt');
  if (!messages || !composer || !promptBox) return;

  // Keep the original roomy chat viewport; only refine message widths.
  const layout = document.createElement('style');
  layout.textContent = `
    .v3-tools{display:flex;gap:7px;flex-wrap:wrap;padding:9px 12px;border-top:1px dashed #b9ad96;background:#fffdf5}
    .v3-btn{border:2px solid var(--ink);border-radius:10px;padding:7px 10px;background:#fff;font:600 11px 'Space Grotesk';box-shadow:2px 2px 0 var(--ink)}
    .v3-btn:active{transform:translate(1px,1px);box-shadow:1px 1px 0 var(--ink)}
    .v3-modal{position:fixed;inset:0;z-index:80;background:#17171799;display:none;align-items:center;justify-content:center;padding:14px}
    .v3-modal.open{display:flex}.v3-dialog{width:min(900px,100%);max-height:90vh;overflow:auto;background:var(--paper);border:3px solid var(--ink);border-radius:18px;padding:14px;box-shadow:7px 7px 0 var(--ink)}
    .v3-dialog-head{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px}
    .v3-dialog textarea{width:100%;min-height:180px;background:white}
    .v3-preview{width:100%;height:55vh;border:2px solid var(--ink);background:white;border-radius:10px}
    .v3-file{display:none}
    @media(max-width:650px){.v3-preview{height:48vh}}
  `;
  document.head.append(layout);

  const toolbar = document.createElement('div');
  toolbar.className = 'v3-tools';
  toolbar.innerHTML = `
    <button class="v3-btn" id="v3File">＋ Dokumen</button>\n    <button class="v3-btn" id="v3Search" aria-pressed="false">⌕ Web Search OFF</button>
    <button class="v3-btn" id="v3Voice">🎙 Voice</button>
    <button class="v3-btn" id="v3Code">⌘ Code Playground</button>
    <button class="v3-btn" id="v3Memory">Memory</button>
    <button class="v3-btn" id="v3Share">Bagikan</button>
    <button class="v3-btn" id="v3Export">↓ TXT</button>
    <button class="v3-btn" id="v3PDF">PDF</button>
    <input class="v3-file" id="v3FileInput" type="file" accept=".txt,.md,.csv,.json,.pdf">
  `;
  composer.parentNode.insertBefore(toolbar, composer);

  const modal = document.createElement('div');
  modal.className='v3-modal';
  modal.innerHTML='<section class="v3-dialog"><div class="v3-dialog-head"><b id="v3Title">Code Playground</b><button class="v3-btn" id="v3Close">Tutup ✕</button></div><textarea id="v3CodeInput" spellcheck="false" placeholder="Tulis HTML, CSS, atau JavaScript di sini..."></textarea><div class="v3-tools" style="padding-left:0"><button class="v3-btn" id="v3Run">▶ Jalankan</button><button class="v3-btn" id="v3Copy">Salin kode</button></div><iframe class="v3-preview" id="v3Frame" sandbox="allow-scripts"></iframe></section>';
  document.body.append(modal);
  const codeInput=$('#v3CodeInput'), frame=$('#v3Frame');
  $('#v3Code').onclick=()=>{modal.classList.add('open');codeInput.focus()};
  $('#v3Close').onclick=()=>modal.classList.remove('open');
  modal.addEventListener('click',e=>{if(e.target===modal)modal.classList.remove('open')});
  $('#v3Run').onclick=()=>{frame.srcdoc=codeInput.value};
  $('#v3Copy').onclick=async()=>{try{await navigator.clipboard.writeText(codeInput.value);toast('Kode disalin')}catch{toast('Tidak bisa menyalin kode')}};

  // Optional web search mode: attach live search results to the next prompt.
  window.frissWebSearchEnabled = false;
  window.setFrissSearchMode = enabled => {
    window.frissWebSearchEnabled = !!enabled;
    const button = $('#v3Search');
    if (button) {
      button.textContent = enabled ? '⌕ Web Search ON' : '⌕ Web Search OFF';
      button.style.background = enabled ? 'var(--mint)' : '#fff';
      button.setAttribute('aria-pressed', String(!!enabled));
    }
  };
  $('#v3Search').onclick = () => {
    const enabled = !window.frissWebSearchEnabled;
    window.setFrissSearchMode(enabled);
    toast(enabled ? 'Web Search aktif untuk pesan berikutnya.' : 'Web Search dimatikan.');
  };

  // Voice input via browser speech recognition (availability depends on browser/device).
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  const voiceBtn=$('#v3Voice');
  if (!Speech) { voiceBtn.title='Browser ini belum mendukung voice input'; voiceBtn.onclick=()=>toast('Voice input belum didukung browser ini.'); }
  else voiceBtn.onclick=()=>{
    const recognition=new Speech(); recognition.lang='id-ID'; recognition.interimResults=true;
    voiceBtn.textContent='Mendengarkan…';
    recognition.onresult=e=>{let text='';for(let i=e.resultIndex;i<e.results.length;i++)text+=e.results[i][0].transcript;promptBox.value=text;promptBox.dispatchEvent(new Event('input'))};
    recognition.onerror=()=>toast('Voice input gagal atau izin mikrofon ditolak.');
    recognition.onend=()=>voiceBtn.textContent='🎙 Voice';
    try{recognition.start()}catch{voiceBtn.textContent='🎙 Voice'}
  };

  // TXT/MD/CSV/JSON and PDF text extraction using PDF.js CDN.
  const fileInput=$('#v3FileInput');
  $('#v3File').onclick=()=>fileInput.click();
  fileInput.onchange=async()=>{
    const file=fileInput.files?.[0]; if(!file)return;
    if(file.size>8*1024*1024){toast('Dokumen maksimal 8 MB.');fileInput.value='';return}
    try{
      let content='';
      if(file.type==='application/pdf'||file.name.toLowerCase().endsWith('.pdf')){
        if(!window.pdfjsLib){
          await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';s.onload=resolve;s.onerror=reject;document.head.append(s)});
          window.pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        }
        const pdf=await pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;
        const pages=[];for(let n=1;n<=Math.min(pdf.numPages,30);n++){const page=await pdf.getPage(n);const text=await page.getTextContent();pages.push(text.items.map(x=>x.str).join(' '))}
        content=pages.join('\n\n');
      }else content=await file.text();
      if(!content.trim())throw Error('Teks dokumen tidak terbaca.');
      const clipped=content.slice(0,18000);
      promptBox.value=(promptBox.value.trim()?promptBox.value.trim()+'\n\n':'')+'Tolong analisis dokumen berikut ('+file.name+'):\n\n'+clipped+(content.length>18000?'\n\n[Dokumen dipotong karena batas konteks.]':'');
      promptBox.dispatchEvent(new Event('input'));promptBox.focus();toast('Dokumen dimuat ke kolom chat.');
    }catch(e){toast('Gagal membaca dokumen: '+e.message)}
    fileInput.value='';
  };

  // Local memory: stays in this browser and is sent only with this user's chat requests.
  const memoryKey='frissUserMemoryV1';
  window.frissGetMemory=()=>{try{return localStorage.getItem(memoryKey)||''}catch{return ''}};
  const memoryModal=document.createElement('div');
  memoryModal.className='v3-modal';
  memoryModal.innerHTML='<section class="v3-dialog" style="max-width:560px"><div class="v3-dialog-head"><b>Memory FRISS AI</b><button class="v3-btn" id="v3MemoryClose">Tutup ✕</button></div><p style="font-size:12px;line-height:1.5">Catatan ini tersimpan hanya di browser/perangkat ini. Jangan masukkan password atau data sensitif. Memory akan disertakan sebagai konteks saat chat.</p><textarea id="v3MemoryText" maxlength="4000" placeholder="Contoh: Aku sedang belajar C++ dan suka penjelasan singkat..."></textarea><div class="v3-tools" style="padding-left:0"><button class="v3-btn" id="v3MemorySave">Simpan memory</button><button class="v3-btn" id="v3MemoryClear">Hapus memory</button></div></section>';
  document.body.append(memoryModal);
  $('#v3Memory').onclick=()=>{ $('#v3MemoryText').value=window.frissGetMemory(); memoryModal.classList.add('open'); };
  $('#v3MemoryClose').onclick=()=>memoryModal.classList.remove('open');
  $('#v3MemorySave').onclick=()=>{const value=$('#v3MemoryText').value.trim();try{localStorage.setItem(memoryKey,value);memoryModal.classList.remove('open');toast('Memory disimpan di perangkat ini.')}catch{toast('Penyimpanan browser penuh.')}};
  $('#v3MemoryClear').onclick=()=>{try{localStorage.removeItem(memoryKey);$('#v3MemoryText').value='';toast('Memory lokal dihapus.')}catch{}};

  // Create an expiring public snapshot only after the user explicitly shares a chat.
  $('#v3Share').onclick=async()=>{
    const chat=typeof currentChat==='function'?currentChat():null;
    if(!chat?.messages?.length)return toast('Belum ada percakapan untuk dibagikan.');
    if(!confirm('Link ini dapat dibuka siapa saja yang memilikinya. Bagikan hanya chat yang tidak berisi data pribadi. Lanjutkan?'))return;
    const button=$('#v3Share');button.disabled=true;
    try{
      const response=await fetch('/api/share',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title:chat.title||'Percakapan FRISS AI',messages:chat.messages.map(m=>({role:m.role==='user'?'user':'assistant',text:String(m.text||'').slice(0,12000)})).slice(-100)})});
      const data=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(data.error||'Gagal membuat link.');
      const url=location.origin+'/share.html?id='+encodeURIComponent(data.id);
      await navigator.clipboard.writeText(url);
      toast('Link chat disalin. Berlaku 30 hari.');
    }catch(e){toast(e.message)}
    finally{button.disabled=false}
  };

  // Export current conversation to TXT or print-to-PDF.
  $('#v3PDF').onclick=()=>{
    const chat=typeof currentChat==='function'?currentChat():null;
    if(!chat?.messages?.length)return toast('Belum ada percakapan untuk diekspor.');
    window.print();
  };
  const printStyle=document.createElement('style');
  printStyle.textContent='@media print{body{background:#fff!important}.top,.hero,.tools,.sectionhead,.composer,.v3-tools,.suggestions,.foot,.chathead,.announcement,.loader,.toast,.msg-actions{display:none!important}.wrap{max-width:none!important;padding:0!important}.chatpanel{border:0!important;box-shadow:none!important}.messages{height:auto!important;overflow:visible!important;background:#fff!important}.msg{break-inside:avoid;max-width:100%!important}.bubble{box-shadow:none!important;border:1px solid #777!important}}';
  document.head.append(printStyle);

  $('#v3Export').onclick=()=>{
    const chat=typeof currentChat==='function'?currentChat():null;
    const records=chat?.messages||[];
    if(!records.length){toast('Belum ada percakapan untuk diekspor.');return}
    const body=records.map(m=>(m.role==='user'?'Kamu':'FRISS AI')+'\n'+m.text).join('\n\n--------------------\n\n');
    const blob=new Blob(['FRISS AI — '+(chat.title||'Percakapan')+'\n\n'+body],{type:'text/plain;charset=utf-8'});
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='friss-chat-'+new Date().toISOString().slice(0,10)+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Chat diekspor sebagai TXT.');
  };

  // Simple local usage counters for this browser only (not global analytics).
  const key='frissV3LocalStats';
  try{const s=JSON.parse(localStorage.getItem(key)||'{}');s.visits=(s.visits||0)+1;s.lastVisit=new Date().toISOString();localStorage.setItem(key,JSON.stringify(s))}catch{}
  const oldAdd=window.addRecord;
  if(typeof oldAdd==='function'&&!window.__frissV3Counted){
    window.__frissV3Counted=true;
  }
})();
