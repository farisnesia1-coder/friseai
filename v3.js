/* FRISS AI V3 enhancement layer */
(() => {
  const $ = s => document.querySelector(s);
  const messages = $('#messages'), composer = $('.composer'), promptBox = $('#prompt');
  if (!messages || !composer || !promptBox) return;

  // Keep the original roomy chat viewport; only refine message widths.
  const layout = document.createElement('style');
  layout.textContent = `
    .v3-tools{position:relative;display:flex;align-items:center;padding:8px 12px;border-top:1px dashed #b9ad96;background:#fffdf5}
    .v3-menu{display:none;position:absolute;left:12px;bottom:calc(100% + 7px);z-index:30;width:min(260px,calc(100vw - 48px));padding:8px;background:#fffdf5;border:2px solid var(--ink);border-radius:13px;box-shadow:4px 4px 0 var(--ink);grid-template-columns:1fr;gap:7px}
    .v3-menu.open{display:grid}.v3-menu .v3-btn{text-align:left;width:100%}.v3-menu-toggle{min-width:94px}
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
    <button class="v3-btn v3-menu-toggle" id="v3MenuToggle" aria-expanded="false">＋ Fitur</button>
    <div class="v3-menu" id="v3Menu">
      <button class="v3-btn" id="v3File">Dokumen (PDF/DOCX/XLSX)</button>
      <button class="v3-btn" id="v3Search" aria-pressed="false">Web Search OFF</button>
      <button class="v3-btn" id="v3Voice">Voice input</button>
      <button class="v3-btn" id="v3Coding" aria-pressed="false">Coding mode OFF</button>
      <button class="v3-btn" id="v3Code">Code Playground</button>
      <button class="v3-btn" id="v3Share">Bagikan chat</button>
      <button class="v3-btn" id="v3Export">Ekspor TXT</button>
      <button class="v3-btn" id="v3PDF">Cetak / PDF</button>
    </div>
    <input class="v3-file" id="v3FileInput" type="file" accept=".txt,.md,.csv,.json,.pdf,.docx,.xlsx,.xls">
  `;
  composer.parentNode.insertBefore(toolbar, composer);
  const menu = $('#v3Menu'), menuToggle = $('#v3MenuToggle');
  menuToggle.onclick = () => {
    const open = menu.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(open));
  };
  toolbar.addEventListener('click', event => {
    if (event.target.closest('.v3-menu .v3-btn')) {
      menu.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
    }
  });
  document.addEventListener('click', event => {
    if (!toolbar.contains(event.target)) {
      menu.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
    }
  });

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

  // Coding mode is a request-level mode; it does not change the global system prompt.
  window.frissCodingModeEnabled = false;
  $('#v3Coding').onclick = () => {
    window.frissCodingModeEnabled = !window.frissCodingModeEnabled;
    const enabled = window.frissCodingModeEnabled;
    $('#v3Coding').textContent = enabled ? 'Coding mode ON' : 'Coding mode OFF';
    $('#v3Coding').style.background = enabled ? 'var(--mint)' : '#fff';
    $('#v3Coding').setAttribute('aria-pressed', String(enabled));
    toast(enabled ? 'Coding Assistant aktif untuk chat berikutnya.' : 'Coding Assistant dimatikan.');
  };

  // Text-to-speech output is attached to AI message actions by app.js.
  window.frissSpeak = window.frissSpeak || (text => {
    if (!('speechSynthesis' in window)) return toast('Voice output belum didukung browser ini.');
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(String(text || '').slice(0, 12000));
    utterance.lang = 'id-ID'; window.speechSynthesis.speak(utterance);
  });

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
      const lowerName = file.name.toLowerCase();
      if(file.type==='application/pdf'||lowerName.endsWith('.pdf')){
        if(!window.pdfjsLib){
          await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';s.onload=resolve;s.onerror=reject;document.head.append(s)});
          window.pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        }
        const pdf=await pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;
        const pages=[];for(let n=1;n<=Math.min(pdf.numPages,30);n++){const page=await pdf.getPage(n);const text=await page.getTextContent();pages.push(text.items.map(x=>x.str).join(' '))}
        content=pages.join('\n\n');
      }else if(lowerName.endsWith('.docx')){
        if(!window.mammoth){
          await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.8.0/mammoth.browser.min.js';s.onload=resolve;s.onerror=reject;document.head.append(s)});
        }
        const result=await mammoth.extractRawText({arrayBuffer:await file.arrayBuffer()});
        content=result.value||'';
      }else if(lowerName.endsWith('.xlsx')||lowerName.endsWith('.xls')){
        if(!window.XLSX){
          await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';s.onload=resolve;s.onerror=reject;document.head.append(s)});
        }
        const workbook=XLSX.read(await file.arrayBuffer(),{type:'array'});
        content=workbook.SheetNames.map(name=>'SHEET: '+name+'\\n'+XLSX.utils.sheet_to_csv(workbook.Sheets[name])).join('\\n\\n');
      }else content=await file.text();
      if(!content.trim())throw Error('Teks dokumen tidak terbaca.');
      const clipped=content.slice(0,18000);
      promptBox.value=(promptBox.value.trim()?promptBox.value.trim()+'\n\n':'')+'Tolong analisis dokumen berikut ('+file.name+'):\n\n'+clipped+(content.length>18000?'\n\n[Dokumen dipotong karena batas konteks.]':'');
      promptBox.dispatchEvent(new Event('input'));promptBox.focus();toast('Dokumen dimuat ke kolom chat.');
    }catch(e){toast('Gagal membaca dokumen: '+e.message)}
    fileInput.value='';
  };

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
