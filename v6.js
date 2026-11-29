/* FRISS AI V6 — 20 integrated productivity modules */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const prompt = $('#prompt'), sendButton = $('#sendBtn'), headActions = $('.head-actions');
  if (!prompt || !sendButton || !headActions || window.__frissV6Loaded) return;
  window.__frissV6Loaded = true;
  const css = document.createElement('style');
  css.textContent = `
    .v6-launch{border:2px solid var(--ink);border-radius:10px;background:var(--pink);padding:7px 10px;font:700 11px 'Space Grotesk';box-shadow:2px 2px 0 var(--ink)}
    .v6-overlay{position:fixed;inset:0;z-index:88;background:#17171799;display:none;align-items:center;justify-content:center;padding:12px}
    .v6-overlay.open{display:flex}.v6-window{width:min(900px,100%);max-height:90vh;overflow:auto;background:var(--paper);border:3px solid var(--ink);border-radius:18px;box-shadow:7px 7px 0 var(--ink);padding:15px}
    .v6-top{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}
    .v6-top h2{font-size:21px;margin:0}.v6-sub{font:10px 'DM Mono';opacity:.65;margin-top:3px}
    .v6-close,.v6-module,.v6-small{border:2px solid var(--ink);border-radius:10px;background:#fff;padding:8px 10px;font:700 11px 'Space Grotesk';box-shadow:2px 2px 0 var(--ink)}
    .v6-groups{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
    .v6-group{border:2px solid var(--ink);border-radius:13px;background:#fff;padding:11px}
    .v6-group h3{font-size:13px;margin:0 0 9px}
    .v6-items{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
    .v6-module{text-align:left;min-height:62px;box-shadow:none;display:flex;flex-direction:column;gap:4px}
    .v6-module strong{font-size:11px}.v6-module small{font-size:9px;font-weight:400;opacity:.65;line-height:1.35}
    .v6-module:nth-child(3n+1){background:#fff3b0}.v6-module:nth-child(3n+2){background:#e8f3ff}
    .v6-view{margin-top:12px;border:2px dashed #aaa;border-radius:12px;padding:11px;background:#fff}
    .v6-view:empty{display:none}.v6-view h3{margin:0 0 8px;font-size:14px}
    .v6-view input,.v6-view textarea{width:100%;border:2px solid var(--ink);border-radius:9px;padding:9px;margin:4px 0;font:12px 'Space Grotesk';background:#fffdf5}
    .v6-view textarea{min-height:85px}.v6-task{display:flex;align-items:center;gap:8px;padding:7px 0;border-bottom:1px dashed #ccc;font-size:12px}
    .v6-task span{flex:1;overflow-wrap:anywhere}.v6-task.done span{text-decoration:line-through;opacity:.5}
    .v6-actions{display:flex;gap:7px;flex-wrap:wrap;margin-top:8px}
    .v6-note{font:10px 'DM Mono';line-height:1.5;opacity:.65;margin-top:10px}
    @media(max-width:600px){.v6-groups{grid-template-columns:1fr}.v6-items{grid-template-columns:repeat(2,minmax(0,1fr))}.v6-window{padding:11px;max-height:94vh}}
  `;
  document.head.append(css);
  const groups = [
    {name:'AI INTELLIGENCE',items:[
      ['AI Agent','Menyelesaikan tugas kompleks dengan rencana dan tahapan.','agent'],
      ['Deep Research 2.0','Riset multi-kueri dengan sumber dan batasan bukti.','research'],
      ['Context Intelligence 2.0','Memakai konteks chat aktif secara terarah.','context'],
      ['Smart Task Router','Mengaktifkan mode coding, riset, atau chat sesuai tugas.','router'],
      ['AI Debate','Membandingkan argumen pro dan kontra.','debate'],
      ['Fact Checker','Memeriksa klaim dengan hasil pencarian web.','fact']
    ]},
    {name:'CREATION & CODING',items:[
      ['AI Code Builder','Membuat proyek kode dari brief.','code'],
      ['Live Code Preview','Membuka playground untuk menjalankan HTML/CSS/JS.','preview'],
      ['AI Debugger','Menganalisis error dan menyarankan perbaikan.','debug'],
      ['AI UI Designer','Merancang struktur dan visual UI/UX.','ui'],
      ['Diagram Generator','Membuat flowchart dan mind map berbasis Mermaid.','diagram'],
      ['Document Studio','Menyusun dokumen, laporan, atau proposal.','document']
    ]},
    {name:'PRODUCTIVITY',items:[
      ['Smart Task Manager','Daftar tugas lokal di perangkat.','tasks'],
      ['AI Planner','Menyusun jadwal dan prioritas.','planner'],
      ['Workspace 2.0','Membuka penyimpanan catatan lokal.','workspace'],
      ['Chat Branching 2.0','Membuat cabang dari jawaban AI.','branch'],
      ['File Intelligence','Menganalisis dokumen dan file.','files']
    ]},
    {name:'INTERACTION & CONTROL',items:[
      ['Voice Conversation','Percakapan suara bergiliran memakai fitur browser.','voice'],
      ['Browser Agent','Menelusuri web dan merangkum hasil yang ditemukan.','browser'],
      ['Automation Builder','Mendesain alur kerja otomatis dengan persetujuan.','automation']
    ]}
  ];
  const overlay = document.createElement('div');
  overlay.className = 'v6-overlay';
  overlay.innerHTML = `<section class="v6-window" role="dialog" aria-modal="true" aria-label="FRISS AI V6 Studio">
    <div class="v6-top"><div><h2>FRISS AI V6 Studio</h2><div class="v6-sub">20 MODUL TERINTEGRASI · ALL IN ONE</div></div><button class="v6-close" id="v6Close">Tutup ✕</button></div>
    <div class="v6-groups" id="v6Groups"></div><div class="v6-view" id="v6View"></div>
    <div class="v6-note">Modul AI mengirim instruksi ke chat FRISS. Task Manager dan Workspace menyimpan data secara lokal di browser. Pencarian dan voice bergantung pada layanan serta dukungan perangkat.</div>
  </section>`;
  document.body.append(overlay);
  const groupsEl = $('#v6Groups', overlay), view = $('#v6View', overlay);
  const taskKey = 'frissV6Tasks';
  let tasks = [];
  try { tasks = JSON.parse(localStorage.getItem(taskKey) || '[]'); if (!Array.isArray(tasks)) tasks = []; } catch { tasks = []; }
  let voiceActive = false, recognition = null, voiceObserver = null, lastVoiceMessage = null;
  function toast(message) { const t=$('#toast');if(t){t.textContent=message;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2200);} }
  function open() { overlay.classList.add('open'); }
  function close() { overlay.classList.remove('open'); }
  function ask(text, options = {}) {
    close();
    if (options.search) window.setFrissSearchMode?.(true);
    if (options.research) { window.frissResearchModeEnabled = true; window.setFrissSearchMode?.(true); }
    if (options.coding) window.frissCodingModeEnabled = true;
    if (options.context) window.frissContextModeEnabled = true;
    prompt.value = text;
    prompt.dispatchEvent(new Event('input', {bubbles:true}));
    $('#chatSection')?.scrollIntoView({behavior:'smooth',block:'start'});
    prompt.focus();
    sendButton.click();
  }
  function renderGroups() {
    groupsEl.innerHTML = '';
    groups.forEach(group => {
      const section=document.createElement('section');section.className='v6-group';
      const heading=document.createElement('h3');heading.textContent=group.name;section.append(heading);
      const items=document.createElement('div');items.className='v6-items';
      group.items.forEach(([name,desc,id])=>{
        const button=document.createElement('button');button.className='v6-module';
        const strong=document.createElement('strong');strong.textContent=name;
        const small=document.createElement('small');small.textContent=desc;
        button.append(strong,small);button.addEventListener('click',()=>runModule(id));items.append(button);
      });
      section.append(items);groupsEl.append(section);
    });
  }
  function showTasks() {
    view.innerHTML='';
    const heading=document.createElement('h3');heading.textContent='Smart Task Manager';view.append(heading);
    const input=document.createElement('input');input.placeholder='Tulis tugas baru...';input.maxLength=180;view.append(input);
    const add=document.createElement('button');add.className='v6-small';add.textContent='Tambah tugas';
    const list=document.createElement('div');
    function save(){try{localStorage.setItem(taskKey,JSON.stringify(tasks.slice(0,100)));}catch{toast('Penyimpanan perangkat penuh.');}}
    function draw(){
      list.innerHTML='';
      if(!tasks.length){const empty=document.createElement('p');empty.className='v6-note';empty.textContent='Belum ada tugas. Tambahkan tugas pertama lu.';list.append(empty);}
      tasks.forEach((task,index)=>{
        const row=document.createElement('label');row.className='v6-task'+(task.done?' done':'');
        const check=document.createElement('input');check.type='checkbox';check.checked=!!task.done;
        check.addEventListener('change',()=>{task.done=check.checked;save();draw();});
        const text=document.createElement('span');text.textContent=task.text;
        const del=document.createElement('button');del.className='v6-small';del.textContent='Hapus';
        del.addEventListener('click',()=>{tasks.splice(index,1);save();draw();});
        row.append(check,text,del);list.append(row);
      });
    }
    add.addEventListener('click',()=>{const value=input.value.trim();if(!value)return;if(tasks.length>=100)return toast('Maksimal 100 tugas.');tasks.unshift({text:value,done:false,createdAt:Date.now()});input.value='';save();draw();});
    input.addEventListener('keydown',e=>{if(e.key==='Enter')add.click();});
    view.append(add,list);draw();
  }
  function showVoice() {
    view.innerHTML='';
    const heading=document.createElement('h3');heading.textContent='Voice Conversation';view.append(heading);
    const note=document.createElement('p');note.className='v6-note';note.textContent='Mode suara bergiliran: browser mendengarkan, mengirim ucapan sebagai pesan, lalu membacakan jawaban. Perlu izin mikrofon dan dukungan SpeechRecognition + SpeechSynthesis.';view.append(note);
    const button=document.createElement('button');button.className='v6-small';button.textContent=voiceActive?'Matikan voice':'Mulai voice';button.addEventListener('click',()=>{if(voiceActive)stopVoice();else startVoice();button.textContent=voiceActive?'Matikan voice':'Mulai voice';});view.append(button);
  }
  function startVoice() {
    const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!Speech||!('speechSynthesis' in window)){toast('Browser ini belum mendukung voice conversation.');return;}
    voiceActive=true;
    const startListening=()=>{
      if(!voiceActive||recognition)return;
      recognition=new Speech();recognition.lang='id-ID';recognition.interimResults=false;recognition.maxAlternatives=1;
      recognition.onresult=e=>{const spoken=e.results?.[0]?.[0]?.transcript||'';if(spoken.trim()){prompt.value=spoken;prompt.dispatchEvent(new Event('input',{bubbles:true}));sendButton.click();}};
      recognition.onerror=()=>{recognition=null;if(voiceActive)toast('Mikrofon tidak tersedia atau izin ditolak.');};
      recognition.onend=()=>{recognition=null;};
      try{recognition.start();}catch{recognition=null;toast('Gagal memulai mikrofon.');}
    };
    voiceObserver=new MutationObserver(()=>{
      const rows=[...($('#messages')?.querySelectorAll('.msg.ai')||[])];
      const row=rows[rows.length-1];if(!row||row.id==='v2Typing')return;
      const text=row.querySelector('.bubble')?.innerText?.trim()||'';
      if(!text||text===lastVoiceMessage)return;
      lastVoiceMessage=text;
      if(recognition){try{recognition.stop();}catch{}recognition=null;}
      const utterance=new SpeechSynthesisUtterance(text.slice(0,5000));utterance.lang='id-ID';
      utterance.onend=()=>{if(voiceActive)setTimeout(startListening,250);};
      window.speechSynthesis.cancel();window.speechSynthesis.speak(utterance);
    });
    voiceObserver.observe($('#messages'),{childList:true,subtree:true,characterData:true});
    toast('Voice aktif. Izinkan akses mikrofon, lalu bicara.');
    startListening();
  }
  function stopVoice() {
    voiceActive=false;if(recognition){try{recognition.stop();}catch{}recognition=null;}
    if(voiceObserver){voiceObserver.disconnect();voiceObserver=null;}
    if('speechSynthesis' in window)window.speechSynthesis.cancel();
    toast('Voice conversation dimatikan.');
  }
  function runModule(id) {
    const prompts = {
      agent:['Bertindak sebagai AI Agent. Pecah tujuan saya menjadi tahapan yang jelas, kerjakan bagian yang bisa diselesaikan dalam percakapan ini, tunjukkan hasil setiap tahap, dan minta persetujuan sebelum tindakan eksternal atau perubahan yang berdampak. Tujuan: ',{}],
      research:['Lakukan riset mendalam atas topik berikut. Bandingkan sumber, pisahkan fakta dan interpretasi, jelaskan ketidakpastian, dan cantumkan URL sumber yang ditemukan. Topik: ',{search:true,research:true}],
      context:['Gunakan konteks percakapan aktif untuk menjawab. Rangkum keputusan dan batasan relevan sebelum memberi rekomendasi. Permintaan: ',{context:true}],
      router:['Pilih pendekatan paling tepat untuk tugas saya: penjelasan, coding, atau riset. Jelaskan singkat pendekatan yang dipilih lalu kerjakan. Tugas: ',{}],
      debate:['Buat debat terstruktur antara sudut pandang pro dan kontra, lalu evaluasi argumen terkuat dan berikan kesimpulan netral. Topik: ',{}],
      fact:['Periksa klaim berikut menggunakan hasil pencarian web. Beri status didukung/tidak didukung/belum pasti, alasan, dan tautan sumber. Klaim: ',{search:true}],
      code:['Buat solusi coding lengkap sesuai kebutuhan. Sertakan struktur file, kode siap pakai, validasi, dan cara menjalankan. Kebutuhan: ',{coding:true}],
      debug:['Bantu debug masalah berikut. Identifikasi kemungkinan penyebab, minta bukti hanya jika perlu, lalu berikan perbaikan kode lengkap yang relevan. Error/kode: ',{coding:true}],
      ui:['Bertindak sebagai senior UI/UX designer. Buat spesifikasi UI lengkap: hierarki, layout responsif, komponen, state, aksesibilitas, dan detail visual. Brief: ',{}],
      diagram:['Ubah penjelasan berikut menjadi diagram Mermaid yang valid. Berikan kode diagram dan uraian singkat. Materi: ',{}],
      document:['Susun dokumen profesional yang rapi, punya judul, struktur bagian, isi lengkap, dan kesimpulan. Jenis dokumen dan brief: ',{}],
      planner:['Susun rencana realistis berdasarkan prioritas, durasi, tenggat, dan waktu istirahat. Tampilkan jadwal yang mudah diikuti. Target dan batasan: ',{}],
      files:['Analisis file atau teks yang saya lampirkan. Ringkas isi, temukan poin penting, angka, risiko, dan rekomendasi. Jika belum ada file, minta saya mengunggahnya. Fokus analisis: ',{}],
      browser:['Cari informasi dari situs web terkait topik ini, bandingkan hasil dan sertakan tautan sumber. Jangan mengklaim membuka halaman penuh jika hanya tersedia cuplikan. Topik: ',{search:true}],
      automation:['Rancang automation workflow untuk tujuan ini. Buat trigger, langkah, kondisi, izin, penanganan gagal, dan titik persetujuan manusia. Jangan mengaku menjalankan otomatisasi yang belum terhubung. Tujuan: ',{}]
    };
    if(id==='tasks'){showTasks();return;}
    if(id==='voice'){showVoice();return;}
    if(id==='workspace'){close();$('#v5Workspace')?.click();if(!$('#v5Workspace'))toast('Workspace belum tersedia.');return;}
    if(id==='preview'){close();$('#v3Code')?.click();if(!$('#v3Code'))toast('Code Playground belum tersedia.');return;}
    if(id==='files'){close();$('#v3File')?.click();if(!$('#v3File'))toast('Upload dokumen belum tersedia.');return;}
    if(id==='branch'){close();toast('Gunakan tombol Buat cabang di bawah jawaban AI.');return;}
    const entry=prompts[id];if(entry)ask(entry[0],entry[1]);
  }
  const launch=document.createElement('button');launch.className='v6-launch';launch.textContent='V6 Studio';launch.addEventListener('click',open);headActions.append(launch);
  $('#v6Close',overlay).addEventListener('click',close);
  overlay.addEventListener('click',e=>{if(e.target===overlay)close();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
  renderGroups();
  window.frissV6={open,close,stopVoice,modules:groups.reduce((n,g)=>n+g.items.length,0)};
})();