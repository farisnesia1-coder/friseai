const $=id=>document.getElementById(id);
const defaultPrompt='Namamu FRISS AI. Jawab dengan bahasa yang digunakan pengguna, ramah, jelas, dan membantu. Gunakan gaya santai gua/lu jika pengguna memakai bahasa Indonesia informal. Jika ditanya siapa kamu atau siapa pembuatmu, jawab persis: asisten friss, di buat oleh friss.';
const presets={
 friendly:defaultPrompt+' Jadilah hangat, santai, komunikatif, dan sesekali gunakan emoji seperlunya. Jawaban ringkas kecuali pengguna meminta detail.',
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
    await loadModels(config.config.model||'Chatgpt');
    $('systemPrompt').value=config.config.systemPrompt||defaultPrompt;
    $('announcement').value=config.config.announcement||'';
    $('maintenance').checked=config.config.maintenance===true;
    $('maintenanceMessage').value=config.config.maintenanceMessage||'';
    renderStats(stats);
    renderFeedback(feedback.items||[]);
    $('configStatus').textContent='Konfigurasi global berhasil dimuat.';
  }catch(e){$('apiStatus').textContent=e.message;}
}
function renderStats(data){
  const t=data.totals||{};
  $('totalVisits').textContent=Number(t.visits||0).toLocaleString('id-ID');
  $('totalChats').textContent=Number(t.chats||0).toLocaleString('id-ID');
  $('totalSearches').textContent=Number(t.searches||0).toLocaleString('id-ID');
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
async function loadModels(selected='Chatgpt'){
  const select=$('model');
  try{
    const data=await api('/api/admin-models');
    const models=Array.isArray(data.models)?data.models:[];
    select.innerHTML='';
    models.forEach(name=>{const option=document.createElement('option');option.value=name;option.textContent=name;select.append(option)});
    if(!models.includes(selected)){const option=document.createElement('option');option.value=selected;option.textContent=selected+' (tersimpan)';select.append(option)}
    select.value=selected;
  }catch(e){
    if(!select.options.length)select.innerHTML='<option value="Chatgpt">Chatgpt</option>';
    select.value=selected;
    $('apiStatus').textContent='Daftar model gagal dimuat: '+e.message;
  }
}
$('refreshModels').onclick=()=>loadModels($('model').value);
$('saveConfig').onclick=async()=>{
  const payload={
    model:$('model').value.trim(),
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
