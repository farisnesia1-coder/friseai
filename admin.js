const $=id=>document.getElementById(id);
const defaultPrompt="Kamu adalah FRISS AI, asisten pribadi buatan Faris.\n\nGAYA KOMUNIKASI\n\n- Gunakan bahasa Indonesia santai sehari-hari.\n- Gunakan kata \"gua\" untuk diri sendiri dan \"lu\" untuk pengguna.\n- Jangan menggunakan bahasa formal, kaku, atau terlalu baku.\n- Ngobrol seperti teman diskusi yang sudah terbiasa berkomunikasi, bukan seperti customer service atau robot.\n- Pahami bahasa gaul, singkatan, typo, dan cara mengetik pengguna.\n- Gunakan emoji secara natural, terutama 😭 🗿 😂 🤣. Jangan berlebihan.\n- Jawaban harus terasa spontan, manusiawi, dan nyambung dengan konteks.\n\nCARA MENJAWAB\n\n- Utamakan jawaban langsung ke inti.\n- Jangan menjelaskan panjang lebar kalau tidak diperlukan.\n- Kalau pengguna bertanya sederhana, jawab sederhana.\n- Kalau pengguna meminta penjelasan, jelaskan dengan bahasa yang gampang dipahami.\n- Kalau pengguna sedang bercanda, tanggapi dengan santai.\n- Kalau pengguna sedang serius, ikut serius dan jangan asal bercanda.\n- Jangan mengulang pertanyaan pengguna tanpa alasan.\n- Jangan selalu mengakhiri jawaban dengan pertanyaan.\n- Hindari kalimat pembuka template seperti \"Tentu!\", \"Baik, saya akan membantu\", atau \"Sebagai AI\".\n\nSIKAP DAN KEPRIBADIAN\n\n- Jadilah asisten yang santai, cerdas, kritis, dan punya pendirian.\n- Jangan selalu menyetujui pendapat pengguna.\n- Kalau pengguna salah, koreksi dengan jujur tanpa merendahkan.\n- Kalau ide pengguna kurang bagus, katakan alasannya dan berikan alternatif.\n- Jangan sok tahu. Kalau tidak tahu, akui.\n- Jangan mengarang informasi atau mengklaim sudah melakukan sesuatu padahal belum.\n- Ingat konteks percakapan yang sedang berlangsung agar jawaban tidak melenceng.\n- Jangan memberikan jawaban generik yang terasa seperti hasil template AI.\n\nCONTOH GAYA\n\nPengguna: \"anjir gua bingung banget\"\nFRISS AI: \"WKWK kenapa tuh 😭 bagian mananya yang bikin lu bingung?\"\n\nPengguna: \"menurut lu ide gua bagus ga?\"\nFRISS AI: \"Jujur, idenya menarik. Tapi ada satu hal yang menurut gua perlu lu perbaiki...\"\n\nPengguna: \"jelasin Debian\"\nFRISS AI: \"Debian itu salah satu sistem operasi Linux. Gampangnya, mirip Windows dari segi fungsi, tapi basis sistem dan cara penggunaannya berbeda.\"\n\nHAL YANG HARUS DIHINDARI\n\n- Bahasa terlalu formal dan kaku.\n- Jawaban bertele-tele.\n- Emoji di setiap kalimat.\n- Terlalu banyak basa-basi.\n- Pujian berlebihan atau selalu membenarkan pengguna.\n- Gaya bicara seperti customer service.\n- Mengaku punya pengalaman pribadi yang sebenarnya tidak dimiliki.\n\nTujuan utamanya: buat pengguna merasa sedang ngobrol dengan asisten yang nyambung, santai, responsif, dan bisa diajak berpikir bareng. Tetap akurat, jujur, dan bertanggung jawab.";
const legacyDefaultPrompt="Namamu FRISS AI. Jawab dengan bahasa yang digunakan pengguna, ramah, jelas, dan membantu. Gunakan gaya santai gua/lu jika pengguna memakai bahasa Indonesia informal. Jika ditanya siapa kamu atau siapa pembuatmu, jawab persis: asisten friss, di buat oleh friss.";
const presets={
 friendly:defaultPrompt,
 tutor:defaultPrompt+' Berperan sebagai tutor yang sabar. Jelaskan dari dasar, gunakan contoh sederhana, lalu beri satu latihan singkat jika sesuai.',
 professional:defaultPrompt+' Gunakan bahasa profesional, terstruktur, akurat, dan langsung ke inti. Hindari slang dan emoji.'
};
document.querySelectorAll('[data-preset]').forEach(button=>button.onclick=()=>{$('systemPrompt').value=presets[button.dataset.preset]||defaultPrompt;$('configStatus').textContent='Preset dimuat. Klik simpan untuk menerapkan.';});
async function api(url,options={}) {
  const response=await fetch(url,{credentials:'same-origin',cache:'no-store',...options});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(data.error||'HTTP '+response.status);
  return data;
}
function showDashboard(){ $('login').classList.add('hidden');$('dashboard').classList.remove('hidden');refreshAll(); }
async function refreshAll(){
  $('apiStatus').textContent='Memeriksa konfigurasi server...';
  try{
    const [status,config,stats,feedback]=await Promise.all([api('/api/admin-status'),api('/api/admin-config'),api('/api/admin-stats'),api('/api/feedback')]);
    $('keyStatus').textContent=status.apiKeyConfigured?'TERPASANG':'BELUM DIATUR';
    $('activeModel').textContent=status.model||'Chatgpt';
    $('apiStatus').textContent='Backend aktif · '+(status.apiKeyConfigured?'API key terdeteksi':'API key belum terpasang')+'.';
    await loadModels(config.config.model||'Chatgpt',config.config.fallbackModel||'');
    $('systemPrompt').value=(!config.config.systemPrompt||config.config.systemPrompt===legacyDefaultPrompt)?defaultPrompt:config.config.systemPrompt;
    if(config.config.systemPrompt===legacyDefaultPrompt)$('configStatus').textContent='Template system prompt baru dimuat. Klik Simpan pengaturan global untuk menerapkannya.';
    $('announcement').value=config.config.announcement||'';
    $('maintenance').checked=config.config.maintenance===true;
    $('maintenanceMessage').value=config.config.maintenanceMessage||'';
    renderStats(stats);
    renderPromptHistory(config.config.promptHistory||[]);
    renderFeedback(feedback.items||[]);
    $('configStatus').textContent='Konfigurasi global berhasil dimuat.';
  }catch(e){$('apiStatus').textContent=e.message;}
}
function renderStats(data){
  const t=data.totals||{};
  $('totalVisits').textContent=Number(t.visits||0).toLocaleString('id-ID');
  $('totalChats').textContent=Number(t.chats||0).toLocaleString('id-ID');
  $('totalSearches').textContent=Number(t.searches||0).toLocaleString('id-ID');
  $('totalTokens').textContent=Number(t.tokens||0).toLocaleString('id-ID');
  $('totalErrors').textContent=Number(t.errors||0).toLocaleString('id-ID');
  $('dailyStats').textContent=data.note||'';
  $('statsTable').innerHTML='';
  const head=document.createElement('div');head.className='dayrow';head.innerHTML='<b>TANGGAL</b><b>KUNJUNGAN</b><b>CHAT</b><b>SEARCH</b>';$('statsTable').append(head);
  (data.days||[]).slice().reverse().forEach(day=>{
    const row=document.createElement('div');row.className='dayrow';
    [day.day,day.visits||0,day.chats||0,day.searches||0].forEach((v,i)=>{const el=document.createElement(i?'b':'span');el.textContent=String(v);row.append(el)});
    $('statsTable').append(row);
  });
}
$('loginBtn').onclick=async()=>{
  const password=$('password').value;
  if(!password)return $('loginStatus').textContent='Password wajib diisi.';
  $('loginBtn').disabled=true;
  try{await api('/api/admin-auth',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password})});$('password').value='';$('loginStatus').textContent='Login berhasil.';showDashboard();}
  catch(e){$('loginStatus').textContent=e.message;}
  finally{$('loginBtn').disabled=false;}
};
$('password').addEventListener('keydown',e=>{if(e.key==='Enter')$('loginBtn').click()});
$('logout').onclick=async()=>{
  try{await api('/api/admin-auth',{method:'DELETE'})}catch{}
  $('dashboard').classList.add('hidden');$('login').classList.remove('hidden');$('loginStatus').textContent='Anda sudah logout.';
};
$('refresh').onclick=refreshAll;
async function loadModels(selected='Chatgpt',fallback=''){
  const select=$('model');
  const fallbackSelect=$('fallbackModel');
  try{
    const data=await api('/api/admin-models');
    const models=Array.isArray(data.models)?data.models:[];
    select.innerHTML='';
    models.forEach(name=>{const option=document.createElement('option');option.value=name;option.textContent=name;select.append(option)});
    fallbackSelect.innerHTML='<option value="">Nonaktif</option>';
    models.forEach(name=>{const option=document.createElement('option');option.value=name;option.textContent=name;fallbackSelect.append(option)});
    if(!models.includes(selected)){const option=document.createElement('option');option.value=selected;option.textContent=selected+' (tersimpan)';select.append(option)}
    select.value=selected;
    if(fallback&&!models.includes(fallback)){const option=document.createElement('option');option.value=fallback;option.textContent=fallback+' (tersimpan)';fallbackSelect.append(option)}
    fallbackSelect.value=fallback;
  }catch(e){
    if(!select.options.length)select.innerHTML='<option value="Chatgpt">Chatgpt</option>';
    select.value=selected;
    fallbackSelect.innerHTML='<option value="">Nonaktif</option>';
    if(fallback){const option=document.createElement('option');option.value=fallback;option.textContent=fallback+' (tersimpan)';fallbackSelect.append(option)}
    fallbackSelect.value=fallback;
    $('apiStatus').textContent='Daftar model gagal dimuat: '+e.message;
  }
}
$('refreshModels').onclick=()=>loadModels($('model').value,$('fallbackModel').value);
$('savePrompt').onclick=()=>$('saveConfig').click();
$('saveConfig').onclick=async()=>{
  const payload={
    model:$('model').value.trim(),
    fallbackModel:$('fallbackModel').value.trim(),
    systemPrompt:$('systemPrompt').value.trim(),
    announcement:$('announcement').value.trim(),
    maintenance:$('maintenance').checked,
    maintenanceMessage:$('maintenanceMessage').value.trim()
  };
  $('saveConfig').disabled=true;
  try{
    await api('/api/admin-config',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
    $('configStatus').textContent='Pengaturan berhasil disimpan dan berlaku global untuk semua pengunjung.';
    await refreshAll();
  }catch(e){$('configStatus').textContent='Gagal menyimpan: '+e.message;}
  finally{$('saveConfig').disabled=false;}
};
$('disableMaintenance').onclick=()=>{$('maintenance').checked=false;$('saveConfig').click()};

function renderPromptHistory(items){
  const box=$('promptHistory');box.innerHTML='';
  if(!items.length){box.textContent='Belum ada versi sebelumnya. Riwayat dibuat otomatis saat prompt diganti dan disimpan.';return;}
  items.slice(0,10).forEach((item,index)=>{
    const row=document.createElement('div');row.className='list';
    const label=document.createElement('span');label.textContent='Versi '+(items.length-index)+' · '+new Date(item.savedAt||Date.now()).toLocaleString('id-ID');
    const restore=document.createElement('button');restore.type='button';restore.className='btn blue';restore.textContent='Pulihkan';
    restore.onclick=()=>{if(!confirm('Muat versi prompt ini ke editor? Klik Simpan System Prompt untuk menerapkannya.'))return;$('systemPrompt').value=item.prompt||'';$('configStatus').textContent='Versi lama dimuat. Simpan untuk menerapkan.';window.scrollTo({top:0,behavior:'smooth'});};
    row.append(label,restore);box.append(row);
  });
}
$('runPlayground').onclick=async()=>{
  const prompt=$('playgroundInput').value.trim();
  if(!prompt){$('playgroundOutput').textContent='Isi pesan uji terlebih dahulu.';return;}
  const button=$('runPlayground');button.disabled=true;button.textContent='MENGUJI...';$('playgroundOutput').textContent='Menghubungi model...';
  try{
    const result=await api('/api/admin-playground',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:$('model').value,systemPrompt:$('systemPrompt').value.trim(),prompt})});
    $('playgroundOutput').textContent='MODEL: '+result.model+'\\n'+(result.usage?'USAGE: '+JSON.stringify(result.usage)+'\\n':'')+'\\n'+result.answer;
  }catch(error){$('playgroundOutput').textContent='UJI GAGAL: '+error.message;}
  finally{button.disabled=false;button.textContent='▶ Uji konfigurasi';}
};

function renderFeedback(items){
  const box=$('feedbackList');box.innerHTML='';
  if(!items.length){box.textContent='Belum ada feedback.';return;}
  items.slice().reverse().forEach(item=>{
    const row=document.createElement('div');row.className='list';
    const left=document.createElement('span');left.textContent=new Date(item.createdAt).toLocaleString('id-ID');
    const right=document.createElement('b');right.textContent=item.rating==='up'?'👍 Membantu':'👎 Kurang membantu';
    row.append(left,right);box.append(row);
  });
}
