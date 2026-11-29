/* FRISS AI V5 — bundled workspace, branching and intelligence controls */
(() => {
  const $ = s => document.querySelector(s);
  const messages = $('#messages'), composer = $('.composer'), prompt = $('#prompt');
  if (!messages || !composer || !prompt) return;
  const style = document.createElement('style');
  style.textContent = `
    .v5-panel{position:fixed;inset:0;z-index:85;background:#17171799;display:none;align-items:center;justify-content:center;padding:14px}
    .v5-panel.open{display:flex}.v5-dialog{width:min(760px,100%);max-height:88vh;overflow:auto;background:var(--paper);border:3px solid var(--ink);border-radius:18px;padding:16px;box-shadow:7px 7px 0 var(--ink)}
    .v5-head{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px}.v5-head b{font-size:19px}
    .v5-dialog input,.v5-dialog textarea{width:100%;border:2px solid var(--ink);border-radius:10px;padding:11px;background:white;font:13px 'Space Grotesk';margin:6px 0}
    .v5-dialog textarea{min-height:240px;resize:vertical}.v5-row{display:flex;gap:7px;flex-wrap:wrap;margin-top:9px}
    .v5-btn{border:2px solid var(--ink);border-radius:10px;padding:7px 10px;background:white;font:700 11px 'Space Grotesk';box-shadow:2px 2px 0 var(--ink)}
    .v5-btn.active{background:var(--mint)}.v5-branch{margin:5px 2px 0}
    .v5-note{font:11px 'DM Mono';opacity:.7;line-height:1.5}
    @media(max-width:600px){.v5-dialog textarea{min-height:190px}}
  `;
  document.head.append(style);
  const toolbar = document.createElement('div');
  toolbar.className = 'v3-tools';
  toolbar.innerHTML = `
    <button class="v5-btn" id="v5Workspace">Workspace</button>
    <button class="v5-btn" id="v5Context" aria-pressed="false">Context OFF</button>
    <button class="v5-btn" id="v5Research" aria-pressed="false">Deep Research OFF</button>
  `;
  composer.parentNode.insertBefore(toolbar, composer);
  const panel = document.createElement('div');
  panel.className = 'v5-panel';
  panel.innerHTML = `<section class="v5-dialog" role="dialog" aria-modal="true" aria-label="FRISS Workspace">
    <div class="v5-head"><b>FRISS Workspace</b><button class="v5-btn" id="v5Close">Tutup ✕</button></div>
    <input id="v5Title" maxlength="80" placeholder="Nama catatan / dokumen">
    <textarea id="v5Content" placeholder="Tulis ide, catatan, draft, atau kode di sini..."></textarea>
    <div class="v5-note">Workspace tersimpan lokal di browser/perangkat ini. Tidak dikirim ke server kecuali lu memasukkannya ke chat.</div>
    <div class="v5-row"><button class="v5-btn active" id="v5Save">Simpan lokal</button><button class="v5-btn" id="v5Insert">Masukkan ke chat</button><button class="v5-btn" id="v5New">Dokumen baru</button></div>
    <div id="v5Docs" class="v5-row"></div>
  </section>`;
  document.body.append(panel);
  const key='frissV5Workspace';
  let docs=[]; try{docs=JSON.parse(localStorage.getItem(key)||'[]');if(!Array.isArray(docs))docs=[]}catch{docs=[]}
  let selected=null;
  const title=$('#v5Title'), body=$('#v5Content'), docsBox=$('#v5Docs');
  function saveDocs(){try{localStorage.setItem(key,JSON.stringify(docs.slice(0,50)))}catch{window.alert('Penyimpanan lokal penuh. Hapus beberapa dokumen.')}renderDocs()}
  function renderDocs(){
    docsBox.innerHTML='';
    docs.forEach(doc=>{const b=document.createElement('button');b.className='v5-btn'+(doc.id===selected?' active':'');b.textContent=doc.title||'Tanpa judul';b.onclick=()=>{selected=doc.id;title.value=doc.title;body.value=doc.content;renderDocs()};docsBox.append(b)});
  }
  $('#v5Workspace').onclick=()=>{panel.classList.add('open');renderDocs();};
  $('#v5Close').onclick=()=>panel.classList.remove('open');
  panel.addEventListener('click',e=>{if(e.target===panel)panel.classList.remove('open')});
  $('#v5New').onclick=()=>{selected=null;title.value='';body.value='';title.focus();};
  $('#v5Save').onclick=()=>{
    const name=title.value.trim()||'Dokumen '+new Date().toLocaleDateString('id-ID');
    if(selected){const item=docs.find(x=>x.id===selected);if(item){item.title=name;item.content=body.value;item.updatedAt=Date.now()}}
    else{selected=Date.now().toString(36);docs.unshift({id:selected,title:name,content:body.value,updatedAt:Date.now()})}
    saveDocs();toast('Dokumen tersimpan di perangkat ini.');
  };
  $('#v5Insert').onclick=()=>{if(!body.value.trim())return toast('Workspace masih kosong.');prompt.value=(prompt.value.trim()?prompt.value.trim()+'\n\n':'')+'Konteks dari FRISS Workspace ('+(title.value.trim()||'Dokumen')+'):\n'+body.value;prompt.dispatchEvent(new Event('input'));prompt.focus();panel.classList.remove('open');};
  renderDocs();
  window.frissContextModeEnabled=false;
  $('#v5Context').onclick=()=>{window.frissContextModeEnabled=!window.frissContextModeEnabled;const on=window.frissContextModeEnabled;$('#v5Context').textContent='Context '+(on?'ON':'OFF');$('#v5Context').classList.toggle('active',on);$('#v5Context').setAttribute('aria-pressed',String(on));toast(on?'Context Intelligence aktif untuk percakapan ini.':'Context Intelligence dimatikan.')};
  window.frissResearchModeEnabled=false;
  $('#v5Research').onclick=()=>{window.frissResearchModeEnabled=!window.frissResearchModeEnabled;const on=window.frissResearchModeEnabled;window.setFrissSearchMode?.(on);$('#v5Research').textContent='Deep Research '+(on?'ON':'OFF');$('#v5Research').classList.toggle('active',on);$('#v5Research').setAttribute('aria-pressed',String(on));toast(on?'Deep Research aktif: beberapa pencarian akan digabung.':'Deep Research dimatikan.')};
  window.frissV5={branchFromMessage(index){
    const chat=typeof currentChat==='function'?currentChat():null;
    if(!chat||!Array.isArray(chat.messages))return toast('Chat tidak ditemukan.');
    const messagesCopy=chat.messages.slice(0,index+1).map(m=>({...m,id:Date.now().toString(36)+Math.random().toString(36).slice(2,6)}));
    if(!messagesCopy.length)return;
    const next={id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),title:(chat.title||'Percakapan')+' · Cabang',createdAt:Date.now(),updatedAt:Date.now(),messages:messagesCopy};
    chats.unshift(next);activeChatId=next.id;saveChats();renderMessages();toast('Cabang chat baru dibuat.');
  }};
  function decorateBranchButtons(){
    const rows=[...messages.querySelectorAll('.msg.ai')];
    rows.forEach(row=>{
      if(row.dataset.v5Branch==='1'||row.id==='v2Typing')return;
      const actions=row.querySelector('.msg-actions');
      if(!actions)return;
      const index=[...messages.children].indexOf(row);
      const button=document.createElement('button');button.className='v5-btn v5-branch';button.textContent='Buat cabang';
      button.onclick=()=>window.frissV5?.branchFromMessage(index);
      actions.append(button);
      row.dataset.v5Branch='1';
    });
  }
  const observer=new MutationObserver(decorateBranchButtons);
  observer.observe(messages,{childList:true,subtree:true});
  decorateBranchButtons();
})();
