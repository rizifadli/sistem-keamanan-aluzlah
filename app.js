const $=(s,r=document)=>r.querySelector(s);
const STORE_PREFIX='aluzlah_keam_v67_';
function readStore(k,fallback=null){try{const raw=localStorage.getItem(STORE_PREFIX+k);return raw?JSON.parse(raw):fallback;}catch{return fallback;}}
function writeStore(k,v){try{if(v===null||v===undefined)localStorage.removeItem(STORE_PREFIX+k);else localStorage.setItem(STORE_PREFIX+k,JSON.stringify(v));}catch{}}
function clearAppStorage(){try{Object.keys(localStorage).forEach(k=>{if(k.startsWith(STORE_PREFIX))localStorage.removeItem(k);});}catch{}}

const state={
  token:localStorage.getItem('aluzlah_token')||'',
  user:readStore('user',null),
  module:'dashboard',
  theme:localStorage.getItem('aluzlah_theme')||'light',
  apiCache:new Map(),
  apiPending:new Map(),
  camera:null,
  stream:null
};

const CACHE_TTL={
  'me':45000,
  'dashboard.summary':20000,
  'records.list':25000,
  'patrol.list':20000,
  'patrol.today':15000,
  'patrol.dashboard':15000,
  'santri.violationCounts':30000,
  'pemberitahuan.list':30000,
  'evaluasi.list':30000,
  'users.list':30000
};
const READ_ONLY_ACTIONS=new Set([...Object.keys(CACHE_TTL),'health','izin.invoice','patrol.users','audit.list','patrol.photo','santri.violationCounts','santri.violationList','izin.history','izin.counts']);

const modules={
 santri:{title:'Data Santri',fields:[['NIS','Nomor Induk'],['Nama','Nama Santri',true],['Kelas','Kelas',true],['Asrama','Asrama'],['Kamar','Kamar'],['JenisKelamin','Jenis Kelamin',true,'select',['LAKI-LAKI','PEREMPUAN']],['Status','Status',true,'select',['AKTIF','NONAKTIF','CUTI','LULUS','KELUAR']],['KontakWali','Kontak Wali'],['Alamat','Alamat','textarea']]},
 izin:{title:'Manajemen Perizinan',fields:[['SantriID','ID Santri'],['NamaSantri','Nama Santri',true],['JenisIzin','Jenis Izin',true,'select',['PULANG','BEROBAT','KELUARGA','KEPERLUAN LAIN']],['Alasan','Alasan','textarea'],['TanggalMulai','Tanggal Mulai',true,'date'],['TanggalSelesai','Tanggal Selesai',true,'date'],['JamKeluar','Jam Keluar','time'],['JamKembali','Jam Kembali','time'],['Status','Status',true,'select',['AKTIF','NONAKTIF','CUTI','LULUS','KELUAR']],['DisetujuiOleh','Disetujui Oleh'],['Catatan','Catatan','textarea']]},
 pelanggaran:{title:'Database Pelanggaran',fields:[['SantriID','ID Santri'],['NamaSantri','Nama Santri',true],['Kategori','Kategori'],['JenisPelanggaran','Jenis Pelanggaran',true],['Deskripsi','Deskripsi','textarea'],['Lokasi','Lokasi'],['Tanggal','Tanggal',true,'date'],['Tingkat','Tingkat','select',['RINGAN','SEDANG','BERAT']],['Tindakan','Tindakan'],['Petugas','Petugas'],['Status','Status','select',['DITINDAKLANJUTI','SELESAI']]]},
 dokumen:{title:'Administrasi Digital',fields:[['Judul','Judul Surat'],['Kategori','Jenis Surat'],['IsiSurat','Isi Surat','textarea'],['FileUrl','PDF','url']]}
};
const nav=[['dashboard','▦','Dashboard'],['santri','♙','Data Santri'],['izin','◷','Manajemen Perizinan'],['pelanggaran','⚑','Database Pelanggaran'],['patroli','⌖','Patroli dan Pengawasan'],['pemberitahuan','♧','Pemberitahuan'],['dokumen','▤','Administrasi Digital'],['users','♙','Manajemen Pengguna'],['evaluasi','▤','Evaluasi'],['profil','⚙','Profil & Akun']];
const roleLabels={SUPER_ADMIN:'Super Admin / Kepala Keamanan',ADMIN_KEAMANAN:'Admin Keamanan',PETUGAS_PATROLI:'Petugas Patroli',PIMPINAN:'Pimpinan Pesantren'};
const roleModules={SUPER_ADMIN:['dashboard','santri','izin','pelanggaran','patroli','pemberitahuan','dokumen','users','evaluasi','profil'],ADMIN_KEAMANAN:['dashboard','santri','izin','pelanggaran','patroli','pemberitahuan','dokumen','evaluasi','profil'],PETUGAS_PATROLI:['patroli','pemberitahuan','pelanggaran','santri','evaluasi','profil'],PIMPINAN:['dashboard','santri','izin','pelanggaran','patroli','pemberitahuan','dokumen','evaluasi','profil']};

function canWrite(m){const r=state.user?.role;if(r==='SUPER_ADMIN')return true;if(r==='ADMIN_KEAMANAN')return ['santri','izin','pelanggaran'].includes(m);if(r==='PETUGAS_PATROLI')return m==='pelanggaran';return false;}
function esc(s){
  // Rapikan tanggal ISO yang berasal dari Google Apps Script/Google Sheets.
  // Tampilkan tanggal saja jika waktunya tepat tengah malam (00:00:00).
  const value=String(s??'').replace(/(\d{4}-\d{2}-\d{2})T00:00:00(?:\.000)?(?:Z|[+-]\d{2}:\d{2})?/g,'$1');
  return value.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

async function api(action,extra={},options={}){
  const isCacheable=Object.prototype.hasOwnProperty.call(CACHE_TTL,action);
  const key=action+':'+JSON.stringify({token:state.token,...extra});
  if(isCacheable && !options.fresh){
    const cached=state.apiCache.get(key);
    if(cached && (Date.now()-cached.at)<CACHE_TTL[action]) return cached.value;
    if(state.apiPending.has(key)) return state.apiPending.get(key);
  }
  const req=(async()=>{
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),28000);
    try{
      const r=await fetch('/api/proxy',{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({action,token:state.token,...extra}),
        signal:controller.signal,
        cache:'no-store'
      });
      let j;
      try{j=await r.json();}catch{throw new Error('Server memberikan respons yang tidak dapat dibaca.');}
      if(!j.ok){
        if(/Sesi/.test(j.message||''))logoutLocal();
        throw new Error(j.message||j.error||'Permintaan gagal');
      }
      if(isCacheable){
        state.apiCache.set(key,{at:Date.now(),value:j.data});
      }else if(!READ_ONLY_ACTIONS.has(action)){
        state.apiCache.clear();
      }
      return j.data;
    }catch(err){
      if(err && err.name==='AbortError') throw new Error('Server terlalu lama merespons. Periksa koneksi dan coba kembali.');
      throw err;
    }finally{
      clearTimeout(timer);
      state.apiPending.delete(key);
    }
  })();
  if(isCacheable && !options.fresh) state.apiPending.set(key,req);
  return req;
}

function toast(s){let t=$('.toast');if(!t){t=document.createElement('div');t.className='toast';document.body.append(t)}t.textContent=s;clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.remove(),3500);}
function applyTheme(){document.documentElement.dataset.theme=state.theme;localStorage.setItem('aluzlah_theme',state.theme);}

function loginView(){
  stopCamera();
  $('#app').innerHTML=`<main class="login-stage"><section class="login-layout"><div class="login-editorial"><div class="login-kicker">SISTEM TERPADU PESANTREN</div><h1>MENJAGA AMANAH,<br><span>MENJAGA KETERTIBAN.</span></h1><div class="login-orbit" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div class="login-note"><div class="login-note-title">AL-UZLAH · KEAMANAN PESANTREN</div><p>Pengelolaan keamanan, perizinan, patroli, dan evaluasi dalam satu sistem yang terintegrasi.</p></div><div class="login-copyright">SISTEM INFORMASI INTERNAL · AL-UZLAH</div></div><section class="login-visual"><div class="login-visual-shade"></div><div class="login-visual-heading"><strong>AL-UZLAH</strong><span>KEAMANAN PESANTREN</span></div><form class="login" id="login" autocomplete="on"><div class="login-form-mark">AU</div><h2>Masuk ke akun Anda</h2><p class="muted">Gunakan username dan password yang telah diberikan administrator.</p><label class="field">Username<input name="username" autocomplete="username" placeholder="Masukkan username" required autofocus></label><label class="field">Password<input name="password" type="password" autocomplete="current-password" placeholder="Masukkan password" required></label><button class="btn" type="submit">Masuk ke Sistem <span aria-hidden="true">→</span></button><small id="login-error" role="alert" class="muted"></small><div class="login-secure"><span aria-hidden="true">●</span> Akses khusus pengguna terdaftar</div></form><div class="login-visual-footer"><span>LINGKUNGAN PONDOK PESANTREN</span><span>01 / 01</span></div></section></section></main>`;
  $('#login').onsubmit=async e=>{
    e.preventDefault();
    const form=e.currentTarget,b=$('button[type="submit"]',form),error=$('#login-error');
    if(b.disabled)return;
    b.disabled=true;b.setAttribute('aria-busy','true');error.textContent='';
    try{
      const f=new FormData(form);
      const d=await api('login',{username:String(f.get('username')||'').trim(),password:f.get('password')});
      state.token=d.token;
      state.user=d.user;
      localStorage.setItem('aluzlah_token',d.token);
      writeStore('user',d.user);
      if(d.dashboard){writeStore('dash',d.dashboard);}
      render();
    }catch(err){
      error.textContent=err.message;
    }finally{
      b.disabled=false;b.removeAttribute('aria-busy');
    }
  };
}

function logoutLocal(){
  stopCamera();
  state.token='';state.user=null;
  state.apiCache.clear();state.apiPending.clear();
  localStorage.removeItem('aluzlah_token');
  clearAppStorage();
  loginView();
}

function allowed(m){return (roleModules[state.user?.role]||[]).includes(m);}

function prefetchData(){
  const mods=roleModules[state.user?.role]||[];
  if(mods.includes('dashboard')) api('dashboard.summary').then(d=>writeStore('dash',d)).catch(()=>{});
  if(mods.includes('patroli')){
    api('patrol.today').then(d=>writeStore('patrol_today',d)).catch(()=>{});
    const now=new Date();
    api('patrol.list',{year:now.getFullYear(),month:now.getMonth()+1,day:''}).then(d=>writeStore('patrol_list_cur',d)).catch(()=>{});
  }
  if(mods.includes('pemberitahuan')) api('pemberitahuan.list').then(d=>writeStore('pemberitahuan',d)).catch(()=>{});
}

function switchModule(mod){
  stopCamera();
  state.module=allowed(mod)?mod:(roleModules[state.user?.role]||['dashboard'])[0];
  document.querySelectorAll('[data-nav]').forEach(btn=>btn.classList.toggle('active',btn.dataset.nav===state.module));
  const titleEl=$('#topbar-title');
  if(titleEl)titleEl.textContent=nav.find(n=>n[0]===state.module)?.[2]||'Dashboard';
  $('#sidebar')?.classList.remove('open');
  loadModule();
}

function render(){
  stopCamera();
  if(!allowed(state.module))state.module=(roleModules[state.user?.role]||['dashboard'])[0];
  applyTheme();
  $('#app').innerHTML=`<div class="shell"><aside class="sidebar" id="sidebar"><div class="brand">AL-UZLAH<small>KEAMANAN PESANTREN</small></div><div class="nav">${nav.filter(n=>allowed(n[0])).map(n=>`<button data-nav="${n[0]}" class="${state.module===n[0]?'active':''}">${n[1]} &nbsp; ${n[2]}</button>`).join('')}</div><div class="side-bottom"><small>${esc(state.user?.nama)}<br><span style="color:#a7c4c9">${esc(roleLabels[state.user?.role]||state.user?.role)}</span></small><button class="btn ghost" id="theme">Ubah tema</button><button class="btn ghost" id="logout">Keluar</button></div></aside><main class="main"><header class="topbar"><div class="top-actions"><button class="btn ghost mobile-menu" id="menu">☰</button><strong id="topbar-title">${nav.find(n=>n[0]===state.module)?.[2]||'Dashboard'}</strong></div><span class="who muted">${esc(state.user?.nama)}</span></header><section class="content" id="view"></section></main></div>`;
  document.querySelectorAll('[data-nav]').forEach(b=>b.onclick=()=>switchModule(b.dataset.nav));
  $('#theme').onclick=()=>{state.theme=state.theme==='light'?'dark':'light';applyTheme();};
  $('#logout').onclick=async()=>{const tok=state.token;logoutLocal();if(tok)fetch('/api/proxy',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'logout',token:tok})}).catch(()=>{});};
  $('#menu').onclick=()=>$('#sidebar').classList.toggle('open');
  loadModule();
  prefetchData();
}

function renderDashboardHtml(view,d){
  const stats=d.monthlyStats||[];
  const monthNames=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
  const now=new Date(), currentYear=now.getFullYear(), currentMonth=String(now.getMonth()+1).padStart(2,'0');
  const monthOptions=monthNames.map((m,i)=>`<option value="${String(i+1).padStart(2,'0')}" ${String(i+1).padStart(2,'0')===currentMonth?'selected':''}>${m}</option>`).join('');
  const renderBars=(items,key,label)=>{
    const max=Math.max(1,...items.map(x=>Number(x[key]||0)));
    return items.map(x=>{const value=Number(x[key]||0);const h=Math.max(value>0?3:0,(value/max)*100);return `<div class="bar-chart-item"><div class="bar-chart-value">${value.toLocaleString('id-ID')}%</div><div class="bar-chart-track"><div class="bar-chart-fill ${label}" style="height:${h}%" title="${esc(x.bulan)}: ${value}%"></div></div><div class="bar-chart-label">${esc(String(x.bulan||'').slice(2))}</div></div>`;}).join('')||'<div class="empty">Belum ada data pada tahun ini.</div>';
  };
  const chart=(title,key,label,items)=>{
    return `<section class="card stats-chart-card"><div class="dashboard-section-title"><div><h2>${title}</h2><p class="muted">Persentase per bulan dibanding jumlah santri aktif.</p></div><label class="dashboard-filter chart-year-filter">Tahun<input id="${label}-chart-year" type="number" inputmode="numeric" min="1" max="9999" step="1" value="${currentYear}" placeholder="Contoh: 2027" aria-label="Ketik tahun ${title.toLowerCase()}"></label></div><div class="bar-chart" role="img" aria-label="${title}" id="${label}-bar-chart">${renderBars(items,key,label)}</div></section>`;
  };
  const currentYearStats=stats.filter(x=>String(x.bulan||'').startsWith(String(currentYear)+'-'));
  view.innerHTML=`<section class="welcome-banner"><div><span class="welcome-kicker">SISTEM MANAJEMEN KEAMANAN</span><h1>Selamat datang, ${esc(state.user?.nama||'Pengguna')}</h1><p>Pantau aktivitas keamanan dan kelola kegiatan pesantren dari satu tempat.</p></div><div class="welcome-mark">AL<br><small>UZLAH</small></div></section><div class="dashboard-section-title"><div><h2>Ringkasan Operasional</h2><p class="muted">Data terkini dari sistem keamanan.</p></div><span class="pill">${esc(roleLabels[state.user?.role]||state.user?.role)}</span></div><div class="grid">${[['Santri Aktif',d.totalSantri],['Perizinan Aktif',d.izinAktif],['Pelanggaran Bulan Ini',d.pelanggaranBulanIni],['Patroli Hari Ini',d.patroliHariIni]].map((x,i)=>`<div class="card metric-card metric-${i}"><div class="metric-label">${x[0]}</div><div class="metric">${x[1]}</div><span class="metric-foot">Data terintegrasi</span></div>`).join('')}</div><section class="card percentage-tabs-card"><div class="percentage-tabs" role="tablist" aria-label="Persentase keamanan"><button type="button" class="percentage-tab active" id="tab-izin" role="tab" aria-selected="true" aria-controls="percentage-tab-panel" data-percentage-tab="izin">Persentase Perizinan</button><button type="button" class="percentage-tab" id="tab-pelanggaran" role="tab" aria-selected="false" aria-controls="percentage-tab-panel" data-percentage-tab="pelanggaran">Persentase Pelanggaran</button></div><div id="percentage-tab-panel" class="percentage-tab-panel" role="tabpanel"><div class="percentage-panel-heading"><div class="metric-label" id="percentage-panel-title">Persentase Perizinan</div><div class="metric percentage-panel-value" id="percentage-panel-value">0%</div><span class="metric-foot">Rasio terhadap jumlah santri aktif pada periode terpilih</span></div><div class="dashboard-filter-row"><label class="dashboard-filter">Bulan<select id="percentage-month">${monthOptions}</select></label><label class="dashboard-filter">Tahun<input id="percentage-year" type="number" inputmode="numeric" min="1" max="9999" step="1" value="${currentYear}" placeholder="Contoh: 2027" aria-label="Ketik tahun perizinan atau pelanggaran"></label></div></div></section><div class="stats-chart-grid">${chart('Statistik Perizinan','izinPersen','izin',currentYearStats)}${chart('Statistik Pelanggaran','pelanggaranPersen','pelanggaran',currentYearStats)}</div>`;
  const percentagePeriods={
    izin:{month:currentMonth,year:String(currentYear)},
    pelanggaran:{month:currentMonth,year:String(currentYear)}
  };
  let activePercentageTab='izin';
  const updatePercentagePanel=()=>{
    const config=activePercentageTab==='izin'?{title:'Persentase Perizinan',key:'izinPersen'}:{title:'Persentase Pelanggaran',key:'pelanggaranPersen'};
    const period=percentagePeriods[activePercentageTab];
    const monthSelect=$('#percentage-month'),yearSelect=$('#percentage-year');
    if(monthSelect)monthSelect.value=period.month;
    if(yearSelect && yearSelect.value!==period.year)yearSelect.value=period.year;
    const row=stats.find(x=>String(x.bulan||'')===`${period.year}-${period.month}`);
    const value=Number(row?.[config.key]||0);
    $('#percentage-panel-title').textContent=config.title;
    $('#percentage-panel-value').textContent=`${value.toLocaleString('id-ID')}%`;
    document.querySelectorAll('[data-percentage-tab]').forEach(btn=>{
      const selected=btn.dataset.percentageTab===activePercentageTab;
      btn.classList.toggle('active',selected);btn.setAttribute('aria-selected',String(selected));
    });
  };
  document.querySelectorAll('[data-percentage-tab]').forEach(btn=>btn.addEventListener('click',()=>{
    activePercentageTab=btn.dataset.percentageTab;updatePercentagePanel();
  }));
  $('#percentage-month')?.addEventListener('change',e=>{percentagePeriods[activePercentageTab].month=e.target.value;updatePercentagePanel();});
  $('#percentage-year')?.addEventListener('change',e=>{
    const raw=String(e.target.value||'').trim();
    const year=Number(raw);
    if(/^\d{1,4}$/.test(raw)&&Number.isInteger(year)&&year>=1&&year<=9999){
      percentagePeriods[activePercentageTab].year=String(year);
    }
    updatePercentagePanel();
  });
  updatePercentagePanel();
  const bindChartYearFilter=(label,key)=>{
    let lastValidYear=String(currentYear);
    const input=$(`#${label}-chart-year`);
    if(!input)return;
    const applyYear=()=>{
      const raw=String(input.value||'').trim();
      const year=Number(raw);
      if(/^\d{1,4}$/.test(raw)&&Number.isInteger(year)&&year>=1&&year<=9999){
        lastValidYear=String(year);
      }else{
        input.value=lastValidYear;
      }
      const selected=stats.filter(x=>String(x.bulan||'').startsWith(lastValidYear+'-'));
      const target=$(`#${label}-bar-chart`);
      if(target)target.innerHTML=renderBars(selected,key,label);
    };
    input.addEventListener('change',applyYear);
  };
  bindChartYearFilter('izin','izinPersen');
  bindChartYearFilter('pelanggaran','pelanggaranPersen');
}
function renderRecordsHtml(view,m,mod,d){
  const santri=mod==='santri';
  const all=d.items||[];
  const violationCounts=readStore('santri_violation_counts',{});
  const opts=(key)=>[...new Set(all.map(x=>String(x[key]||'').trim()).filter(Boolean))].sort();
  view.innerHTML=`<h1>${m.title}</h1><p class="sub">Kelola dan perbarui data ${m.title.toLowerCase()}.</p><div class="toolbar"><input class="search" id="search" placeholder="Cari data…">${santri?`<label class="field">Kelas<select id="filter-kelas"><option value="">Semua kelas</option>${opts('Kelas').map(x=>`<option>${esc(x)}</option>`).join('')}</select></label><label class="field">Asrama<select id="filter-asrama"><option value="">Semua asrama</option>${opts('Asrama').map(x=>`<option>${esc(x)}</option>`).join('')}</select></label><label class="field">Kamar<select id="filter-kamar"><option value="">Semua kamar</option>${opts('Kamar').map(x=>`<option>${esc(x)}</option>`).join('')}</select></label>`:''}${canWrite(mod)?'<button class="btn" id="add">＋ Tambah data</button>':''}</div><div class="table-wrap"><table><thead><tr>${(santri?m.fields:m.fields).slice(0,santri?6:6).map(f=>`<th>${f[1]}</th>`).join('')}${santri?'<th>Jumlah Pelanggaran</th>':''}${mod==='izin'?'<th>Jumlah Izin</th><th>Bukti Perizinan</th>':''}<th>Aksi</th></tr></thead><tbody id="tbody"></tbody></table><div class="empty" id="records-empty" style="display:none">Belum ada data.</div></div>`;
  const draw=()=>{
    const q=($('#search')?.value||'').toLowerCase(),k=$('#filter-kelas')?.value||'',a=$('#filter-asrama')?.value||'',r=$('#filter-kamar')?.value||'';
    const filtered=all.filter(x=>(!q||Object.values(x).some(v=>String(v).toLowerCase().includes(q)))&&(!k||String(x.Kelas||'')===k)&&(!a||String(x.Asrama||'')===a)&&(!r||String(x.Kamar||'')===r));
    $('#tbody').innerHTML=filtered.map(x=>{
      if(!santri)return recordRow(x,m,mod);
      const count=Number(violationCounts['ID:'+String(x.SantriID||'')]||violationCounts['NIS:'+String(x.NIS||'')]||violationCounts['NAMA:'+String(x.Nama||'').trim().toLowerCase()]||0);
      return `<tr>${m.fields.slice(0,6).map(f=>`<td>${esc(x[f[0]]||'-')}</td>`).join('')}<td><button class="btn secondary" data-santri-violations="${esc(x.SantriID)}" data-santri-nis="${esc(x.NIS||'')}" data-santri-name="${esc(x.Nama)}">${count} pelanggaran</button></td><td>${canWrite(mod)?`<div class="actions"><button class="btn secondary edit" data-id="${esc(x.SantriID)}">Edit</button><button class="btn danger del" data-id="${esc(x.SantriID)}">Hapus</button></div>`:'<span class="muted">Lihat</span>'}</td></tr>`;
    }).join('');
    $('#records-empty').style.display=filtered.length?'none':'block';
    bindRows(m,mod,filtered);
    $('#tbody').querySelectorAll('[data-santri-violations]').forEach(b=>b.onclick=()=>showSantriViolations(b.dataset.santriViolations,b.dataset.santriName,b.dataset.santriNis));
  };
  if(canWrite(mod))$('#add').onclick=()=>openForm(m,null,mod);
  $('#search').oninput=draw;
  ['filter-kelas','filter-asrama','filter-kamar'].forEach(id=>$('#'+id)?.addEventListener('change',draw));
  draw();
  if(mod==='izin'){api('izin.counts',{},{}).then(counts=>{document.querySelectorAll('.izin-history').forEach(b=>{const id=b.dataset.santriId,name=(b.dataset.santriName||'').trim().toLowerCase();const count=Number(counts['ID:'+id]||counts['NAMA:'+name]||0);b.textContent=`${count} izin · Lihat riwayat`;});}).catch(()=>{});}
  if(santri){api('santri.violationCounts',{},{}).then(x=>{writeStore('santri_violation_counts',x);draw();}).catch(()=>{});}
}
async function showSantriViolations(id,nama,nis){
  try{
    const rows=await api('santri.violationList',{santriId:id,nis,nama},{fresh:true});
    const back=document.createElement('div');back.className='modal-back';back.innerHTML=`<section class="modal"><div class="modal-head"><h2>Riwayat Pelanggaran</h2><button class="btn ghost" id="close-santri-pel">Tutup</button></div><p><b>${esc(nama)}</b> · ${rows.length} pelanggaran tercatat</p><div class="table-wrap"><table><thead><tr><th>Tanggal</th><th>Jenis</th><th>Tingkat</th><th>Status</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${esc(x.Tanggal||'-')}</td><td>${esc(x.JenisPelanggaran||'-')}</td><td>${esc(x.Tingkat||'-')}</td><td>${esc(x.Status||'-')}</td></tr>`).join('')}</tbody></table></div></section>`;
    document.body.append(back);$('#close-santri-pel',back).onclick=()=>back.remove();back.onclick=e=>{if(e.target===back)back.remove();};
  }catch(e){toast(e.message||'Riwayat pelanggaran gagal dimuat');}
}


async function loadModule(){
  const view=$('#view');if(!view)return;
  const mod=state.module;
  try{
    if(mod==='patroli'){await renderPatrol(view);return;}
    if(mod==='pemberitahuan'){await renderAnnouncements(view);return;}
    if(mod==='dokumen'){await renderDocuments(view);return;}
    if(mod==='dashboard'){
      const cached=readStore('dash',null);
      renderDashboardHtml(view,cached||{totalSantri:0,izinAktif:0,pelanggaranBulanIni:0,patroliHariIni:0,monthlyStats:[]});
      const d=await api('dashboard.summary',{},{fresh:!!cached});
      if(state.module!==mod)return;
      writeStore('dash',d);
      renderDashboardHtml(view,d);
      return;
    }
    if(mod==='profil'){await renderProfile(view);return;}
    if(mod==='users'){
      const isSuperAdmin=state.user?.role==='SUPER_ADMIN';
      const cached=readStore('users',null);
      const drawUsers=(rows)=>{
        view.innerHTML=`<h1>Manajemen Pengguna</h1><div class="toolbar"><span></span><button class="btn" id="add-user">＋ Tambah pengguna</button></div><div class="table-wrap"><table><thead><tr><th>Nama</th><th>Username</th><th>Role</th><th>Status</th>${isSuperAdmin?'<th>Aksi</th>':''}</tr></thead><tbody>${rows.map(x=>`<tr><td>${esc(x.nama)}</td><td>${esc(x.username)}</td><td>${esc(roleLabels[x.role]||x.role)}</td><td>${esc(x.status)}</td>${isSuperAdmin?`<td><button class="btn secondary" data-reset-pass="${esc(x.userId)}">Ganti Password</button></td>`:''}</tr>`).join('')}</tbody></table></div>`;
        $('#add-user').onclick=openUserForm;
        if(isSuperAdmin){
          view.querySelectorAll('[data-reset-pass]').forEach(btn=>btn.onclick=()=>{
            writeStore('selected_pwd_user',btn.dataset.resetPass);
            switchModule('profil');
          });
        }
      };
      drawUsers(Array.isArray(cached)?cached:[]);
      const rows=await api('users.list',{},{fresh:Array.isArray(cached)});
      if(state.module!==mod)return;
      writeStore('users',rows);
      drawUsers(rows);
      return;
    }
    if(mod==='evaluasi'){await renderEvaluasi(view);return;}
    const m=modules[mod];
    const cacheKey='rec_'+mod;
    const cached=readStore(cacheKey,null);
    renderRecordsHtml(view,m,mod,(cached && Array.isArray(cached.items))?cached:{items:[]});
    const requests=[api('records.list',{module:mod,page:1,limit:100},{fresh:!!cached})];if(mod==='santri'&&!readStore('rec_pelanggaran',null))requests.push(api('records.list',{module:'pelanggaran',page:1,limit:100}));const results=await Promise.all(requests);const d=results[0];if(results[1])writeStore('rec_pelanggaran',results[1]);
    if(state.module!==mod)return;
    writeStore(cacheKey,d);
    renderRecordsHtml(view,m,mod,d);
  }catch(e){
    if(state.module===mod) view.innerHTML=`<div class="card"><h2>Gagal memuat data</h2><p class="muted">${esc(e.message)}</p><button class="btn" onclick="loadModule()">Coba lagi</button></div>`;
  }
}

function keyFor(mod){return {santri:'SantriID',izin:'IzinID',pelanggaran:'PelanggaranID',dokumen:'DokumenID'}[mod];}
function recordRow(r,m,mod){let action=canWrite(mod)?`<div class="actions"><button class="btn secondary edit" data-id="${esc(r[keyFor(mod)])}">Edit</button><button class="btn danger del" data-id="${esc(r[keyFor(mod)])}">Hapus</button></div>`:'<span class="muted">Lihat</span>';const cols=mod==='izin'?m.fields.filter(f=>!['JamKeluar','JamKembali','DisetujuiOleh','Catatan'].includes(f[0])):m.fields.slice(0,6);return `<tr>${cols.map(f=>`<td>${esc(r[f[0]]||'-')}</td>`).join('')}${mod==='izin'?`<td><button class="btn secondary izin-history" data-santri-id="${esc(r.SantriID||'')}" data-santri-name="${esc(r.NamaSantri||'')}">Lihat riwayat</button></td><td><button class="btn secondary view-invoice" data-id="${esc(r.IzinID)}">Lihat / Unduh</button></td>`:''}<td>${action}</td></tr>`;}
async function showIzinHistory(santriId,nama){
  try{
    const rows=await api('izin.history',{santriId,namaSantri:nama},{fresh:true});
    const monthNames=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
    const groups={};
    rows.forEach(x=>{const raw=String(x.TanggalMulai||'');const match=raw.match(/^(\d{4})-(\d{2})/);const key=match?`${match[1]}-${match[2]}`:'Tanggal tidak diketahui';(groups[key]||(groups[key]=[])).push(x);});
    const keys=Object.keys(groups).sort((a,b)=>b.localeCompare(a));
    const back=document.createElement('div');back.className='modal-back';
    back.innerHTML=`<section class="modal"><div class="modal-head"><h2>Riwayat Perizinan</h2><button class="btn ghost" id="close-izin-history">Tutup</button></div><p><b>${esc(nama)}</b> · ${rows.length} izin tercatat</p>${keys.length?keys.map(key=>{const [year,month]=key.split('-');const title=month?`${monthNames[Number(month)-1]} ${year}`:key;return `<section class="izin-history-month"><h3>${esc(title)} <span>${groups[key].length} izin</span></h3><div class="table-wrap"><table><thead><tr><th>Jenis Izin</th><th>Alasan</th><th>Tanggal Mulai</th><th>Tanggal Selesai</th><th>Status</th></tr></thead><tbody>${groups[key].map(x=>`<tr><td>${esc(x.JenisIzin||'-')}</td><td>${esc(x.Alasan||'-')}</td><td>${esc(x.TanggalMulai||'-')}</td><td>${esc(x.TanggalSelesai||'-')}</td><td>${esc(x.Status||'-')}</td></tr>`).join('')}</tbody></table></div></section>`;}).join(''):'<div class="empty">Belum ada riwayat izin untuk santri ini.</div>'}</section>`;
    document.body.append(back);$('#close-izin-history',back).onclick=()=>back.remove();back.onclick=e=>{if(e.target===back)back.remove();};
  }catch(e){toast(e.message||'Riwayat perizinan gagal dimuat');}
}

function bindRows(m,mod,items){
  document.querySelectorAll('.izin-history').forEach(b=>b.onclick=()=>showIzinHistory(b.dataset.santriId,b.dataset.santriName));
  document.querySelectorAll('.view-invoice').forEach(b=>b.onclick=async()=>{try{const invoice=await api('izin.invoice',{id:b.dataset.id});showInvoice(invoice);}catch(e){toast(e.message);}});
  document.querySelectorAll('.edit').forEach(b=>b.onclick=async()=>{
    const found=(items||[]).find(x=>String(x[keyFor(mod)])===String(b.dataset.id));
    if(found){openForm(m,found,mod);return;}
    const d=await api('records.list',{module:mod,page:1,limit:100});
    openForm(m,d.items.find(x=>x[keyFor(mod)]===b.dataset.id),mod);
  });
  document.querySelectorAll('.del').forEach(b=>b.onclick=async()=>{if(!confirm('Hapus data ini?'))return;try{await api('records.delete',{module:mod,id:b.dataset.id});writeStore('rec_'+mod,null);writeStore('dash',null);toast('Data dihapus');loadModule();}catch(e){toast(e.message);}});
}
function showInvoice(doc){
  if(!doc||!doc.dataUrl||!doc.dataUrl.startsWith('data:application/pdf;base64,')){toast('Data dokumen PDF tidak diterima dari server. Coba simpan ulang perizinan atau buka kembali tombol Lihat / Unduh.');return;}
  const back=document.createElement('div');back.className='modal-back';
  const preview=doc.previewHtml||'<p>Pratinjau dokumen tidak tersedia. Silakan unduh PDF.</p>';
  back.innerHTML=`<section class="modal invoice-modal"><div class="modal-head"><h2>Bukti Perizinan Santri</h2><button type="button" class="btn ghost" id="close-invoice">Tutup</button></div><div class="permission-document-preview">${preview}</div><div class="toolbar"><span class="muted">Bukti perizinan berdasarkan data tersimpan.</span><button type="button" class="btn" id="download-permission-pdf">Unduh PDF</button></div></section>`;
  document.body.append(back);
  const close=()=>back.remove();
  $('#close-invoice',back).onclick=close;
  back.addEventListener('click',e=>{if(e.target===back)close();});
  $('#download-permission-pdf',back).onclick=()=>{
    try{
      const binary=atob(doc.dataUrl.split(',')[1]),bytes=new Uint8Array(binary.length);
      for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
      const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
      const link=document.createElement('a');link.href=url;link.download=doc.name||'Bukti-Perizinan.pdf';document.body.append(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),1500);
    }catch(err){toast('PDF gagal disiapkan untuk diunduh.');}
  };
}
function openForm(m,row,mod){const fields=m.fields.filter(f=>!(mod==='dokumen'&&f[0]==='FileUrl')).map(f=>{const [k,l,req,type,opts]=f;let el=type==='textarea'?`<textarea name="${k}" rows="3">${esc(row?.[k]||'')}</textarea>`:type==='select'?`<select name="${k}" ${req===true?'required':''}><option value="">Pilih…</option>${opts.map(o=>`<option value="${o}" ${row?.[k]===o?'selected':''}>${o}</option>`).join('')}</select>`:`<input name="${k}" type="${type||'text'}" value="${esc(row?.[k]||'')}" ${req===true?'required':''}>`;return `<label class="field">${l}${req===true?' *':''}${el}</label>`;}).join('');
 const back=document.createElement('div');back.className='modal-back';back.innerHTML=`<form class="modal" id="record-form"><div class="modal-head"><h2>${row?'Ubah':'Tambah'} ${m.title}</h2><button type="button" class="btn ghost" id="close">Tutup</button></div><div class="form-grid">${fields}</div><div class="toolbar"><span class="muted">* Wajib diisi</span><button class="btn">Simpan data</button></div></form>`;document.body.append(back);$('#close',back).onclick=()=>back.remove();$('#record-form',back).onsubmit=async e=>{e.preventDefault();const rec=Object.fromEntries(new FormData(e.currentTarget).entries());try{const res=await api('records.save',{module:mod,id:row?.[keyFor(mod)]||'',record:rec});writeStore('rec_'+mod,null);writeStore('dash',null);back.remove();if(mod==='izin'&&res.invoice?.dataUrl){toast('Perizinan tersimpan. Dokumen perizinan siap dilihat dan diunduh.');showInvoice(res.invoice);}else toast('Data berhasil disimpan');loadModule();}catch(err){toast(err.message);}};}
async function renderProfile(view){
  const u=state.user||{};
  const isSuperAdmin=String(u.role||'').toUpperCase()==='SUPER_ADMIN';
  const buildUserOptions=(users)=>{
    const list=Array.isArray(users)&&users.length?users:[{userId:u.userId,nama:u.nama,username:u.username,role:u.role,status:'AKTIF'}];
    const preselected=readStore('selected_pwd_user','')||u.userId;
    if(preselected) writeStore('selected_pwd_user',null);
    return list.map(x=>`<option value="${esc(x.userId)}" ${String(x.userId)===String(preselected)?'selected':''}>${esc(x.nama)} (@${esc(x.username)}) — ${esc(roleLabels[x.role]||x.role)}</option>`).join('');
  };
  const cachedUsers=readStore('users',[]);
  view.innerHTML=`<h1>Profil &amp; Pengaturan Akun</h1><p class="sub">Informasi akun yang sedang digunakan dan pengaturan keamanan password.</p><div class="form-grid"><section class="card"><h2>Informasi Akun</h2><p><span>Nama Lengkap</span><b>${esc(u.nama||'-')}</b></p><p><span>Username</span><b>${esc(u.username||'-')}</b></p><p><span>Role / Jabatan</span><span class="pill">${esc(roleLabels[u.role]||u.role||'-')}</span></p><p><span>Status Akun</span><b>${esc(u.status||'AKTIF')}</b></p></section>${isSuperAdmin?`<section class="card"><h2>Ganti Password Akun</h2><p class="muted" style="border:0;padding:0 0 12px;display:block">Super Admin dapat mengganti password untuk semua role akun (Super Admin, Admin Keamanan, Petugas Patroli, dan Pimpinan).</p><form id="change-password-form" class="form-grid" style="grid-template-columns:1fr"><label class="field">Pilih Akun / Role Tujuan *<select name="targetUserId" id="pwd-target-user" required>${buildUserOptions(cachedUsers)}</select></label><label class="field">Password Lama Super Admin *<input name="oldPassword" type="password" autocomplete="current-password" placeholder="Masukkan password lama Anda untuk verifikasi" required></label><label class="field">Password Baru *<input name="newPassword" type="password" autocomplete="new-password" minlength="12" placeholder="Minimal 12 karakter" required></label><label class="field">Ulangi Password Baru *<input name="confirmPassword" type="password" autocomplete="new-password" minlength="12" placeholder="Ketik ulang password baru" required></label><div class="toolbar" style="margin:6px 0 0"><span class="muted" id="pwd-status">Minimal 12 karakter</span><button type="submit" class="btn" id="btn-save-password">Simpan Password</button></div></form></section>`:`<section class="card"><h2>Keamanan Password</h2><p class="muted" style="border:0;padding:0;display:block">Perubahan password untuk semua role dikelola secara terpusat oleh <b>Super Admin</b>. Hubungi Super Admin apabila Anda perlu mengganti password akun.</p></section>`}</div>`;
  if(isSuperAdmin){
    api('users.list',{},{}).then(rows=>{
      if(state.module!=='profil')return;
      writeStore('users',rows);
      const sel=$('#pwd-target-user');
      if(sel){
        const cur=sel.value;
        sel.innerHTML=buildUserOptions(rows);
        if(cur)sel.value=cur;
      }
    }).catch(()=>{});
    const form=$('#change-password-form');
    if(form){
      form.onsubmit=async e=>{
        e.preventDefault();
        const fd=new FormData(form);
        const targetUserId=String(fd.get('targetUserId')||'').trim();
        const oldPassword=String(fd.get('oldPassword')||'');
        const newPassword=String(fd.get('newPassword')||'');
        const confirmPassword=String(fd.get('confirmPassword')||'');
        const statusEl=$('#pwd-status');
        const btn=$('#btn-save-password');
        if(newPassword.length<12){toast('Password baru minimal 12 karakter.');return;}
        if(newPassword!==confirmPassword){toast('Ulangi password baru harus sama dengan password baru.');return;}
        btn.disabled=true;
        statusEl.textContent='Memverifikasi dan menyimpan password...';
        try{
          const res=await api('changePassword',{targetUserId,oldPassword,newPassword,confirmPassword});
          form.reset();
          const sel=$('#pwd-target-user');
          if(sel && res?.targetUserId) sel.value=res.targetUserId;
          statusEl.textContent='Password berhasil diperbarui.';
          toast(`Password untuk akun @${res?.username||''} berhasil disimpan.`);
        }catch(err){
          statusEl.textContent=err.message;
          toast(err.message);
        }finally{
          btn.disabled=false;
        }
      };
    }
  }
}

function openUserForm(){const back=document.createElement('div');back.className='modal-back';back.innerHTML=`<form class="modal" id="user-form"><div class="modal-head"><h2>Tambah pengguna</h2><button type="button" class="btn ghost" id="close-user">Tutup</button></div><div class="form-grid"><label class="field">Nama lengkap *<input name="nama" required></label><label class="field">Username *<input name="username" required></label><label class="field">Password awal *<input name="password" type="password" minlength="12" required></label><label class="field">Role *<select name="role" required><option value="">Pilih role</option><option>ADMIN_KEAMANAN</option><option>PETUGAS_PATROLI</option><option>PIMPINAN</option><option>SUPER_ADMIN</option></select></label></div><div class="toolbar"><span></span><button class="btn">Buat akun</button></div></form>`;document.body.append(back);$('#close-user',back).onclick=()=>back.remove();$('#user-form',back).onsubmit=async e=>{e.preventDefault();try{await api('users.create',Object.fromEntries(new FormData(e.currentTarget).entries()));writeStore('users',null);back.remove();toast('Akun dibuat');loadModule();}catch(err){toast(err.message);}};}

function jakartaDateKey(){return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());}
function formatScheduleTime(value){const raw=String(value??'').trim();if(!raw)return '--:--';const m=raw.match(/(?:T|^)(\d{2}):(\d{2})(?::\d{2})?/);return m?`${m[1]}:${m[2]}`:raw;}
function dateFilters(){const d=new Date();return `<div class="filters"><label class="field">Tanggal<input id="pf-day" type="number" min="1" max="31" placeholder="Semua"></label><label class="field">Bulan<select id="pf-month"><option value="">Semua bulan</option>${Array.from({length:12},(_,i)=>`<option value="${i+1}" ${d.getMonth()===i?'selected':''}>${new Date(2000,i,1).toLocaleString('id-ID',{month:'long'})}</option>`).join('')}</select></label><label class="field">Tahun<input id="pf-year" type="number" value="${d.getFullYear()}"></label><button class="btn secondary" id="pf-filter">Terapkan filter</button></div>`;}

// Penyelarasan pembuatan jadwal patroli & absensi petugas patroli dengan absensi_pengurus_aluzlah
async function renderPatrol(view){
  const admin=['SUPER_ADMIN','ADMIN_KEAMANAN'].includes(state.user.role);
  const petugas=state.user.role==='PETUGAS_PATROLI';
  const todayFormatted=new Intl.DateTimeFormat('id-ID',{timeZone:'Asia/Jakarta',weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date());

  if(petugas){
    view.innerHTML=`<h1>Patroli & Pengawasan</h1><p class="sub">Jadwal patroli aktif dan absensi selfie harian · ${todayFormatted}</p><div id="patrol-today-box"></div><h2 style="margin-top:26px">Riwayat Kehadiran Patroli Saya</h2>${dateFilters()}<div id="patrol-history" style="margin-top:12px"></div>`;
    const renderTodayCards=(list)=>{
      const box=$('#patrol-today-box');if(!box)return;
      const cards=(list||[]).map(s=>{
        const a=s.absensi;
        const doneIn=!!a;
        const st=a?.StatusKehadiran||'HADIR';
        const statusDetail=st==='IZIN'?'Izin':st==='SAKIT'?'Sakit':'Hadir';
        return `<article class="card patrol-card"><div class="patrol-card-top"><div><span class="muted">${esc(formatScheduleTime(s.JamMulai))} – ${esc(formatScheduleTime(s.JamSelesai))} WIB</span><h3>${esc(s.NamaJadwal||('Patroli '+(s.Hari||'')))}</h3><div class="muted" style="font-size:12px;margin-top:4px">Area: ${esc(s.Area||'-')} · ${esc(s.HariLabel||'')} · Sesi: ${esc(s.sessionDate)}</div></div><span class="pill" style="${doneIn?'':'background:#e8f0ff;color:#3865a5'}">${doneIn?'Sudah Absen':'Belum Absen'}</span></div>${doneIn?`<div style="margin-top:12px;padding:10px 12px;border-radius:10px;background:var(--soft);font-size:12px">Status: <b>${esc(statusDetail)}</b> (${esc(String(a.JamAbsen||'').slice(0,5))} WIB)${a.KeteranganBersih?`<br>Keterangan: ${esc(a.KeteranganBersih)}`:''}</div>`:`<div class="actions" style="margin-top:14px"><button class="btn" data-attend-status="HADIR" data-attend="${esc(s.JadwalID)}" data-date="${esc(s.sessionDate)}">✓ Hadir</button><button class="btn secondary" data-attend-status="IZIN" data-attend="${esc(s.JadwalID)}" data-date="${esc(s.sessionDate)}">Izin</button><button class="btn secondary" data-attend-status="SAKIT" data-attend="${esc(s.JadwalID)}" data-date="${esc(s.sessionDate)}">Sakit</button></div>`}${s.Catatan?`<p class="muted" style="margin-top:10px">${esc(s.Catatan)}</p>`:''}</article>`;
      }).join('');
      box.innerHTML=`<div class="card" style="margin-top:14px"><div class="patrol-card-top"><div><h2>Jadwal Patroli Hari Ini</h2><p class="muted" style="border:0;padding:0">Berlaku otomatis untuk seluruh petugas patroli aktif</p></div><span class="pill">${(list||[]).length} jadwal aktif</span></div><div class="patrol-cards" style="margin-top:14px">${cards||'<div class="empty" style="grid-column:1/-1">Tidak ada jadwal patroli aktif pada hari ini.</div>'}</div></div>`;
      box.querySelectorAll('[data-attend]').forEach(b=>b.onclick=()=>openSelfieForm(b.dataset.attend,b.dataset.date,b.dataset.attendStatus||'HADIR',reloadAll));
    };
    const renderHistory=(d)=>{
      const hist=$('#patrol-history');if(!hist)return;
      const schedMap=new Map((d.templates||d.schedules||[]).map(x=>[String(x.JadwalID),x]));
      hist.innerHTML=`<div class="table-wrap"><table><thead><tr><th>Tanggal Sesi</th><th>Jam Absen</th><th>Jadwal</th><th>Area</th><th>Status</th><th>Keterangan</th><th>Bukti Selfie</th></tr></thead><tbody>${(d.attendance||[]).map(a=>{const sc=schedMap.get(String(a.JadwalID));const st=a.StatusKehadiran||'HADIR';return `<tr><td>${esc(a.TanggalSesi||a.TanggalAbsen)}</td><td>${esc(a.JamAbsen)}</td><td>${esc(sc?.NamaJadwal||sc?.Hari||a.JadwalID)}</td><td>${esc(sc?.Area||'-')}</td><td><span class="pill">${esc(st)}</span></td><td>${esc(a.KeteranganBersih||'-')}</td><td>${a.FotoFileId?`<button class="btn secondary" data-patrol-photo="${esc(a.KehadiranID)}">Lihat Foto</button>`:'-'}</td></tr>`;}).join('')}</tbody></table>${(d.attendance||[]).length?'':'<div class="empty">Belum ada riwayat kehadiran pada periode ini.</div>'}</div>`;
      hist.querySelectorAll('[data-patrol-photo]').forEach(b=>b.onclick=()=>showPatrolPhoto(b.dataset.patrolPhoto));
    };
    const reloadAll=async(force=false)=>{
      const p={year:$('#pf-year').value,month:$('#pf-month').value,day:$('#pf-day').value};
      const [todayList,listData]=await Promise.all([
        api('patrol.today',{},{fresh:force}),
        api('patrol.list',p,{fresh:force})
      ]);
      if(state.module!=='patroli')return;
      writeStore('patrol_today',todayList);
      renderTodayCards(todayList);
      renderHistory(listData);
    };
    const cachedToday=readStore('patrol_today',null);
    if(Array.isArray(cachedToday)) renderTodayCards(cachedToday);
    $('#pf-filter').onclick=()=>reloadAll(true);
    ['pf-day','pf-month','pf-year'].forEach(id=>$('#'+id).onchange=()=>reloadAll(false));
    await reloadAll(!!cachedToday);
    return;
  }

  // Tampilan Super Admin, Admin Keamanan, dan Pimpinan:
  // Pengaturan Jadwal Kegiatan Patroli (identik dengan absensi_pengurus_aluzlah) + Monitoring & Riwayat
  view.innerHTML=`<h1>Patroli & Pengawasan</h1><p class="sub">Pengaturan jadwal patroli mingguan otomatis untuk seluruh petugas patroli aktif serta monitoring kehadiran.</p><div id="patrol-master"></div><h2 style="margin-top:26px">Monitoring & Riwayat Kehadiran Patroli</h2>${dateFilters()}<div id="patrol-history" style="margin-top:12px"></div>`;
  const renderMasterAndHistory=(d)=>{
    const master=$('#patrol-master'), hist=$('#patrol-history');
    if(!master||!hist)return;
    const templates=d.templates||[];
    master.innerHTML=`<div class="card" style="margin-top:14px"><div class="patrol-card-top"><div><h2>Pengaturan Jadwal Patroli</h2><p class="muted" style="border:0;padding:0">Setiap jadwal aktif otomatis berlaku untuk seluruh petugas patroli aktif (${Number(d.totalOfficers||0)} petugas).</p></div>${admin?'<button class="btn" id="add-schedule">＋ Tambah Jadwal</button>':''}</div><div class="table-wrap" style="margin-top:14px"><table><thead><tr><th>Nama Jadwal</th><th>Jam</th><th>Area</th><th>Hari Aktif</th><th>Status</th><th>Peserta</th>${admin?'<th>Aksi</th>':''}</tr></thead><tbody>${templates.map(s=>`<tr><td><b>${esc(s.NamaJadwal||('Patroli '+(s.Hari||'')))}</b></td><td>${esc(formatScheduleTime(s.JamMulai))}–${esc(formatScheduleTime(s.JamSelesai))}</td><td>${esc(s.Area||'-')}</td><td>${esc(s.HariLabel||s.HariAktif||s.Hari||'-')}</td><td><span class="pill" style="${s.Status==='AKTIF'?'':'background:#fde8e8;color:#a73333'}">${esc(s.Status)}</span></td><td>${s.Status==='AKTIF'?(Number(d.totalOfficers||0)+' petugas'):'-'}</td>${admin?`<td><button class="btn secondary" data-edit-schedule="${esc(s.JadwalID)}">Edit</button></td>`:''}</tr>`).join('')||'<tr><td colspan="7" class="empty">Belum ada jadwal patroli. Tambahkan jadwal pertama.</td></tr>'}</tbody></table></div></div>`;
    const schedMap=new Map(templates.map(x=>[String(x.JadwalID),x]));
    hist.innerHTML=`<div class="table-wrap"><table><thead><tr><th>Tanggal Sesi</th><th>Jam Absen</th><th>Petugas</th><th>Jadwal</th><th>Area</th><th>Status</th><th>Keterangan</th><th>Bukti Selfie</th></tr></thead><tbody>${(d.attendance||[]).map(a=>{const sc=schedMap.get(String(a.JadwalID));const st=a.StatusKehadiran||'HADIR';return `<tr><td>${esc(a.TanggalSesi||a.TanggalAbsen)}</td><td>${esc(a.JamAbsen)}</td><td><b>${esc(a.NamaPetugas)}</b></td><td>${esc(sc?.NamaJadwal||sc?.Hari||a.JadwalID)}</td><td>${esc(sc?.Area||'-')}</td><td><span class="pill">${esc(st)}</span></td><td>${esc(a.KeteranganBersih||'-')}</td><td>${a.FotoFileId?`<button class="btn secondary" data-patrol-photo="${esc(a.KehadiranID)}">Lihat Foto</button>`:'-'}</td></tr>`;}).join('')}</tbody></table>${(d.attendance||[]).length?'':'<div class="empty">Belum ada riwayat kehadiran pada periode yang dipilih.</div>'}</div>`;
    hist.querySelectorAll('[data-patrol-photo]').forEach(b=>b.onclick=()=>showPatrolPhoto(b.dataset.patrolPhoto));
    if(admin){
      $('#add-schedule').onclick=()=>openScheduleForm(()=>reload(true));
      master.querySelectorAll('[data-edit-schedule]').forEach(b=>b.onclick=()=>openScheduleForm(()=>reload(true),templates.find(x=>String(x.JadwalID)===String(b.dataset.editSchedule))));
    }
  };
  const reload=async(force=false)=>{
    const p={year:$('#pf-year').value,month:$('#pf-month').value,day:$('#pf-day').value};
    try{
      const d=await api('patrol.list',p,{fresh:force});
      if(state.module!=='patroli')return;
      if(!p.day && Number(p.month)===(new Date().getMonth()+1) && Number(p.year)===new Date().getFullYear()){
        writeStore('patrol_list_cur',d);
      }
      renderMasterAndHistory(d);
    }catch(err){
      $('#patrol-master').innerHTML=`<div class="empty">Gagal memuat jadwal patroli: ${esc(err.message||'Kesalahan server')}</div>`;
    }
  };
  const cachedList=readStore('patrol_list_cur',null);
  if(cachedList) renderMasterAndHistory(cachedList);
  $('#pf-filter').onclick=()=>reload(true);
  ['pf-day','pf-month','pf-year'].forEach(id=>$('#'+id).onchange=()=>reload(false));
  await reload(!!cachedList);
}

// Modal Pembuatan / Edit Jadwal Patroli — disamakan dengan absensi_pengurus_aluzlah (multi-hari 1..7, jam mulai/selesai, status)
function openScheduleForm(reload,row=null){
  const days=[['1','Senin'],['2','Selasa'],['3','Rabu'],['4','Kamis'],['5','Jumat'],['6','Sabtu'],['7','Minggu']];
  const selectedDays=new Set(String(row?.HariAktif||'1,2,3,4,5,6,7').split(',').map(x=>x.trim()).filter(Boolean));
  const back=document.createElement('div');back.className='modal-back';
  back.innerHTML=`<form class="modal" id="schedule-form"><div class="modal-head"><h2>${row?'Edit Jadwal Patroli':'Tambah Jadwal Patroli'}</h2><button type="button" class="btn ghost" id="close">Tutup</button></div><p class="muted" style="margin-top:0">Setiap jadwal aktif otomatis berlaku untuk seluruh petugas patroli aktif tanpa perlu menambahkan petugas satu per satu.</p><div class="form-grid"><label class="field full">Nama Jadwal *<input name="namaJadwal" placeholder="Contoh: Patroli Malam" value="${esc(row?.NamaJadwal||'')}" required maxlength="150"></label><label class="field">Jam Mulai *<input name="jamMulai" type="time" value="${esc(formatScheduleTime(row?.JamMulai||'22:00'))}" required></label><label class="field">Jam Selesai *<input name="jamSelesai" type="time" value="${esc(formatScheduleTime(row?.JamSelesai||'04:30'))}" required></label><label class="field">Area Patroli *<input name="area" value="${esc(row?.Area||'Seluruh area pondok')}" required maxlength="200"></label><label class="field">Status *<select name="status"><option value="AKTIF" ${String(row?.Status||'AKTIF').toUpperCase()==='AKTIF'?'selected':''}>Aktif</option><option value="NONAKTIF" ${String(row?.Status||'').toUpperCase()==='NONAKTIF'?'selected':''}>Nonaktif</option></select></label><div class="field full">Hari Aktif (1 Senin – 7 Minggu) *<div class="patrol-picker">${days.map(([v,n])=>`<label class="check-row"><input type="checkbox" name="hariAktif" value="${v}" ${selectedDays.has(v)?'checked':''}><span>${v}. ${n}</span></label>`).join('')}</div></div><label class="field full">Catatan (opsional)<textarea name="catatan" rows="2">${esc(row?.Catatan||'')}</textarea></label></div><div class="toolbar"><span class="muted">Jadwal lintas tengah malam (mis. 22:00–04:30) didukung.</span><button class="btn">Simpan Jadwal</button></div></form>`;
  document.body.append(back);
  $('#close',back).onclick=()=>back.remove();
  back.addEventListener('click',e=>{if(e.target===back)back.remove();});
  $('#schedule-form',back).onsubmit=async e=>{
    e.preventDefault();
    const fd=new FormData(e.currentTarget);
    const hariAktif=fd.getAll('hariAktif');
    if(!hariAktif.length){toast('Pilih minimal satu hari aktif.');return;}
    const payload={
      namaJadwal:fd.get('namaJadwal'),
      jamMulai:fd.get('jamMulai'),
      jamSelesai:fd.get('jamSelesai'),
      area:fd.get('area'),
      status:fd.get('status'),
      hariAktif:hariAktif.join(','),
      toleransi:0,
      catatan:fd.get('catatan')
    };
    const btn=$('button:not(#close)',back);
    if(btn)btn.disabled=true;
    try{
      await api(row?'patrol.update':'patrol.create',{...payload,id:row?.JadwalID||''});
      writeStore('patrol_list_cur',null);
      writeStore('patrol_today',null);
      writeStore('dash',null);
      back.remove();
      toast('Jadwal patroli berhasil disimpan.');
      await reload();
    }catch(err){
      toast(err.message);
    }finally{
      if(btn)btn.disabled=false;
    }
  };
}

async function showPatrolPhoto(id){
  try{
    const photo=await api('patrol.photo',{id},{fresh:true});
    const back=document.createElement('div');back.className='modal-back';
    back.innerHTML=`<section class="modal"><div class="modal-head"><h2>Bukti Foto Absensi</h2><button class="btn ghost" id="close-patrol-photo">Tutup</button></div><img src="${photo.dataUrl}" alt="Foto bukti absensi patroli" style="width:100%;max-height:70vh;object-fit:contain;border-radius:12px;background:#102b35"></section>`;
    document.body.append(back);$('#close-patrol-photo',back).onclick=()=>back.remove();back.onclick=e=>{if(e.target===back)back.remove();};
  }catch(e){toast(e.message||'Foto gagal dimuat');}
}

function stopCamera(){
  if(state.stream){
    try{state.stream.getTracks().forEach(t=>t.stop());}catch{}
    state.stream=null;
  }
}

// Modal Absensi Petugas Patroli — disamakan dengan absensi_pengurus_aluzlah (kamera selfie live + fallback unggah + Hadir/Izin/Sakit + keterangan opsional)
function openSelfieForm(jadwalId,tanggalJadwal,status,reload){
  stopCamera();
  const label=status==='IZIN'?'Izin':status==='SAKIT'?'Sakit':'Hadir';
  const back=document.createElement('div');back.className='modal-back';
  back.innerHTML=`<form class="modal" id="selfie-form"><div class="modal-head"><h2>Absensi Patroli — ${label}</h2><button type="button" class="btn ghost" id="close">Tutup</button></div><p class="muted" style="margin-top:0">Ambil foto selfie sebagai bukti ${label.toLowerCase()} patroli (wajib). Tanggal sesi: <b>${esc(tanggalJadwal)}</b>.</p><div class="field">Foto Selfie *<video id="patrol-video" autoplay playsinline muted style="width:100%;max-height:320px;object-fit:cover;background:#102b35;border-radius:12px"></video><canvas id="patrol-canvas" style="display:none"></canvas><img id="selfie-preview" style="display:none;width:100%;max-height:320px;object-fit:contain;background:#102b35;border-radius:12px" alt="Pratinjau selfie"><div class="actions" style="margin-top:8px"><button type="button" class="btn secondary" id="btn-start-cam">Aktifkan Kamera</button><button type="button" class="btn" id="btn-snap" disabled>Ambil Selfie</button><button type="button" class="btn secondary" id="btn-retake" style="display:none">Ambil Ulang</button></div><small class="muted" style="margin-top:6px">Atau pilih foto dari perangkat jika kamera browser tidak tersedia:</small><input type="file" name="foto" accept="image/*" capture="user"></div><label class="field" style="margin-top:12px">Keterangan (opsional)<textarea name="catatan" rows="3" maxlength="500" placeholder="Tuliskan keterangan atau kondisi area patroli jika diperlukan"></textarea></label><div class="toolbar"><span class="muted" id="cam-status">Menyiapkan kamera...</span><button class="btn" id="btn-submit-patrol" disabled>Kirim Absensi ${label}</button></div></form>`;
  document.body.append(back);
  state.camera={photo:null};

  const close=()=>{stopCamera();state.camera=null;back.remove();};
  $('#close',back).onclick=close;
  back.addEventListener('click',e=>{if(e.target===back)close();});

  const video=$('#patrol-video',back),canvas=$('#patrol-canvas',back),preview=$('#selfie-preview',back);
  const btnStart=$('#btn-start-cam',back),btnSnap=$('#btn-snap',back),btnRetake=$('#btn-retake',back),btnSubmit=$('#btn-submit-patrol',back);
  const camStatus=$('#cam-status',back),fileInput=$('input[name=foto]',back);

  const startCam=async()=>{
    try{
      if(!navigator.mediaDevices?.getUserMedia) throw new Error('Kamera langsung tidak tersedia.');
      const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:960},height:{ideal:720}},audio:false});
      if(!document.body.contains(back)){stream.getTracks().forEach(t=>t.stop());return;}
      state.stream=stream;
      video.srcObject=stream;
      await video.play().catch(()=>{});
      btnSnap.disabled=false;
      btnStart.disabled=true;
      camStatus.textContent='Kamera aktif. Silakan ambil selfie.';
    }catch(err){
      camStatus.textContent='Gunakan tombol pilih file di atas untuk mengunggah selfie.';
    }
  };
  btnStart.onclick=startCam;
  startCam();

  btnSnap.onclick=()=>{
    if(!video.videoWidth){toast('Kamera belum siap.');return;}
    canvas.width=video.videoWidth;canvas.height=video.videoHeight;
    canvas.getContext('2d').drawImage(video,0,0);
    state.camera.photo=canvas.toDataURL('image/jpeg',0.78);
    preview.src=state.camera.photo;preview.style.display='block';video.style.display='none';
    btnSnap.style.display='none';btnRetake.style.display='inline-flex';btnSubmit.disabled=false;
    camStatus.textContent='Selfie siap dikirim.';
  };
  btnRetake.onclick=()=>{
    state.camera.photo=null;preview.style.display='none';video.style.display='block';
    btnSnap.style.display='inline-flex';btnRetake.style.display='none';btnSubmit.disabled=true;
    if(!state.stream) startCam();
  };
  fileInput.onchange=()=>{
    const f=fileInput.files[0];if(!f)return;
    const url=URL.createObjectURL(f),img=new Image();
    img.onload=()=>{
      const scale=Math.min(1,1280/Math.max(img.width,img.height));
      canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);
      canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
      URL.revokeObjectURL(url);
      state.camera.photo=canvas.toDataURL('image/jpeg',0.78);
      preview.src=state.camera.photo;preview.style.display='block';video.style.display='none';
      btnSnap.style.display='none';btnRetake.style.display='inline-flex';btnSubmit.disabled=false;
      camStatus.textContent='Foto siap dikirim.';
    };
    img.src=url;
  };

  $('#selfie-form',back).onsubmit=async e=>{
    e.preventDefault();
    if(!state.camera?.photo){toast('Ambil foto selfie terlebih dahulu.');return;}
    btnSubmit.disabled=true;
    camStatus.textContent='Mengirim absensi ke server...';
    try{
      await api('patrol.attend',{
        jadwalId,
        tanggalJadwal,
        status,
        fotoBase64:state.camera.photo,
        catatan:$('textarea[name=catatan]',back).value
      });
      writeStore('patrol_today',null);
      writeStore('patrol_list_cur',null);
      close();
      toast(`Absensi patroli (${label}) berhasil dicatat.`);
      await reload(true);
    }catch(err){
      toast(err.message);
      camStatus.textContent=err.message;
      btnSubmit.disabled=false;
    }
  };
}

async function renderAnnouncements(view){
 const admin=['SUPER_ADMIN','ADMIN_KEAMANAN'].includes(state.user.role);
 const draw=(rows)=>{
  view.innerHTML=`<h1>Pemberitahuan</h1><p class="sub">Informasi kegiatan pesantren, jadwal patroli mingguan, bersih-bersih, dan pengumuman lainnya.</p><div class="toolbar"><span class="muted">${rows.length} pemberitahuan aktif</span>${admin?'<button class="btn" id="add-announcement">＋ Tambah Pemberitahuan</button>':''}</div><div class="announcement-list">${rows.map(x=>`<article class="card announcement-card"><div class="announcement-head"><div><span class="pill">${esc(x.Kategori||'Umum')}</span><h2>${esc(x.Judul)}</h2></div>${admin?`<div class="actions"><button class="btn secondary" data-ann-edit="${esc(x.PemberitahuanID)}">Edit</button><button class="btn danger" data-ann-del="${esc(x.PemberitahuanID)}">Hapus</button></div>`:''}</div><p>${esc(x.Isi).replace(/\n/g,'<br>')}</p><small class="muted">${esc(x.NamaPembuat||'Admin')} · ${esc(x.CreatedAt||'')}</small></article>`).join('')||'<div class="empty">Belum ada pemberitahuan.</div>'}</div>`;
  if(admin){$('#add-announcement').onclick=()=>openAnnouncementForm(null,()=>load(true));document.querySelectorAll('[data-ann-edit]').forEach(b=>b.onclick=()=>openAnnouncementForm(rows.find(x=>x.PemberitahuanID===b.dataset.annEdit),()=>load(true)));document.querySelectorAll('[data-ann-del]').forEach(b=>b.onclick=async()=>{if(!confirm('Hapus pemberitahuan ini?'))return;try{await api('pemberitahuan.delete',{id:b.dataset.annDel});writeStore('pemberitahuan',null);toast('Pemberitahuan dihapus');load(true);}catch(e){toast(e.message);}});}
 };
 const load=async(force=false)=>{
  const rows=await api('pemberitahuan.list',{},{fresh:force});
  if(state.module!=='pemberitahuan')return;
  writeStore('pemberitahuan',rows);
  draw(rows);
 };
 const cached=readStore('pemberitahuan',null);
 draw(Array.isArray(cached)?cached:[]);
 await load(!!cached);
}
function openAnnouncementForm(row,reload){
 const back=document.createElement('div');back.className='modal-back';back.innerHTML=`<form class="modal" id="announcement-form"><div class="modal-head"><h2>${row?'Edit':'Tambah'} Pemberitahuan</h2><button type="button" class="btn ghost" id="close-ann">Tutup</button></div><div class="form-grid"><label class="field full">Judul *<input name="judul" required maxlength="180" value="${esc(row?.Judul||'')}"></label><label class="field">Kategori<select name="kategori">${['Umum','Jadwal Patroli','Kebersihan','Kegiatan','Pengumuman'].map(x=>`<option ${row?.Kategori===x?'selected':''}>${x}</option>`).join('')}</select></label><label class="field">Status<select name="status"><option value="AKTIF" ${!row||row.Status==='AKTIF'?'selected':''}>Aktif</option><option value="NONAKTIF" ${row?.Status==='NONAKTIF'?'selected':''}>Nonaktif</option></select></label><label class="field">Tanggal Mulai<input type="date" name="tanggalMulai" value="${esc(row?.TanggalMulai||'')}"></label><label class="field">Tanggal Selesai<input type="date" name="tanggalSelesai" value="${esc(row?.TanggalSelesai||'')}"></label><label class="field full">Isi Pemberitahuan *<textarea name="isi" rows="6" required>${esc(row?.Isi||'')}</textarea></label></div><div class="toolbar"><span></span><button class="btn">Simpan Pemberitahuan</button></div></form>`;document.body.append(back);$('#close-ann',back).onclick=()=>back.remove();$('#announcement-form',back).onsubmit=async e=>{e.preventDefault();const data=Object.fromEntries(new FormData(e.currentTarget).entries());try{await api('pemberitahuan.save',{...data,id:row?.PemberitahuanID||''});writeStore('pemberitahuan',null);back.remove();toast('Pemberitahuan tersimpan');reload();}catch(err){toast(err.message);}};
}

async function renderEvaluasi(view){
  const admin=state.user.role==='SUPER_ADMIN';
  const draw=(rows)=>{
    view.innerHTML=`<h1>Evaluasi Keamanan</h1><p class="sub">Catatan evaluasi internal. Penulisan hanya dapat dilakukan Super Admin; penerima ditentukan berdasarkan role.</p>${admin?'<div class="toolbar"><span class="muted">Pilih satu atau beberapa role penerima.</span><button class="btn" id="add-evaluasi">＋ Tulis Evaluasi</button></div>':''}<div class="evaluation-list">${rows.map(x=>`<article class="card evaluation-card"><div class="evaluation-meta"><span>${esc(x.NamaPembuat||'Super Admin')}</span><span>${esc(x.CreatedAt||'')}</span></div><h2>${esc(x.Judul)}</h2><p>${esc(x.Isi).replace(/\n/g,'<br>')}</p><div class="evaluation-target">Terlihat oleh: ${esc(String(x.TargetRoles||'').split(',').map(r=>({ALL:'Seluruh role',ADMIN_KEAMANAN:'Admin Keamanan',PETUGAS_PATROLI:'Petugas Patroli',PIMPINAN:'Pimpinan Pesantren'}[r]||r)).join(', '))}</div></article>`).join('')||'<div class="empty">Belum ada evaluasi yang ditujukan kepada role Anda.</div>'}</div>`;
    if(admin)$('#add-evaluasi').onclick=openEvaluationForm;
  };
  const cached=readStore('evaluasi',null);
  draw(Array.isArray(cached)?cached:[]);
  const rows=await api('evaluasi.list',{},{fresh:Array.isArray(cached)});
  if(state.module!=='evaluasi')return;
  writeStore('evaluasi',rows);
  draw(rows);
}
function openEvaluationForm(){const back=document.createElement('div');back.className='modal-back';back.innerHTML=`<form class="modal" id="evaluation-form"><div class="modal-head"><h2>Tulis Evaluasi</h2><button type="button" class="btn ghost" id="close-eval">Tutup</button></div><label class="field">Judul Evaluasi *<input name="judul" required maxlength="180"></label><label class="field" style="margin-top:14px">Isi Evaluasi *<textarea name="isi" rows="8" required></textarea></label><div class="field" style="margin-top:14px">Dapat dilihat oleh *<div class="patrol-picker"><label class="check-row"><input type="checkbox" name="targetRoles" value="ALL"><span>Seluruh role</span></label>${[['ADMIN_KEAMANAN','Admin Keamanan'],['PETUGAS_PATROLI','Petugas Patroli'],['PIMPINAN','Pimpinan Pesantren']].map(x=>`<label class="check-row"><input type="checkbox" name="targetRoles" value="${x[0]}"><span>${x[1]}</span></label>`).join('')}</div></div><div class="toolbar"><span></span><button class="btn">Publikasikan Evaluasi</button></div></form>`;document.body.append(back);$('#close-eval',back).onclick=()=>back.remove();const all=$('input[value="ALL"]',back);all.onchange=()=>{if(all.checked)back.querySelectorAll('input[name="targetRoles"]:not([value="ALL"])').forEach(x=>x.checked=false);};back.querySelectorAll('input[name="targetRoles"]:not([value="ALL"])').forEach(x=>x.onchange=()=>{if(x.checked)all.checked=false;});$('#evaluation-form',back).onsubmit=async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const targetRoles=f.getAll('targetRoles');try{await api('evaluasi.create',{judul:f.get('judul'),isi:f.get('isi'),targetRoles});writeStore('evaluasi',null);back.remove();toast('Evaluasi berhasil dipublikasikan');loadModule();}catch(err){toast(err.message);}};}
const templates={
 'SURAT PERIZINAN':'SURAT KETERANGAN PERIZINAN SANTRI\n\nNomor: [NOMOR SURAT]\n\nYang bertanda tangan di bawah ini menerangkan bahwa:\nNama: [NAMA SANTRI]\nKelas: [KELAS]\n\nDiberikan izin untuk [KEPERLUAN] pada tanggal [TANGGAL].\nAlasan: [ALASAN]\n\nDemikian surat ini dibuat untuk dipergunakan sebagaimana mestinya.\n\nCianjur, [TANGGAL]\nPetugas Keamanan,\n\n\n[NAMA PETUGAS]',
 'SURAT PEMANGGILAN':'SURAT PEMANGGILAN\n\nNomor: [NOMOR SURAT]\n\nKepada Yth. Orang Tua/Wali dari [NAMA SANTRI]\n\nDengan hormat,\nKami mengundang Bapak/Ibu untuk hadir di Pondok Pesantren Al-Uzlah pada:\nHari/Tanggal: [HARI/TANGGAL]\nWaktu: [WAKTU]\nKeperluan: [KEPERLUAN]\n\nDemikian disampaikan. Terima kasih.\n\nHormat kami,\nBagian Keamanan',
 'BERITA ACARA':'BERITA ACARA\n\nPada hari ini [HARI/TANGGAL], bertempat di Pondok Pesantren Al-Uzlah, telah dibuat berita acara mengenai:\n\nUraian kejadian:\n[URAIAN KEJADIAN]\n\nPihak terkait:\n[PIHAK TERKAIT]\n\nTindak lanjut:\n[TINDAK LANJUT]\n\nDemikian berita acara ini dibuat dengan sebenar-benarnya.\n\nPetugas,\n\n\n[NAMA PETUGAS]'
};
async function renderDocuments(view){
  const writable=['SUPER_ADMIN','ADMIN_KEAMANAN'].includes(state.user.role);
  const draw=(rows)=>{
    view.innerHTML=`<h1>Administrasi Digital</h1><p class="sub">Kelola bukti perizinan berbentuk invoice dan dokumen administrasi digital.</p><div class="toolbar"><span class="muted">Dokumen administrasi digital dapat dibuat dan diunduh dalam format PDF.</span>${writable?'<button class="btn" id="new-doc">＋ Buat Dokumen</button>':''}</div><div class="table-wrap"><table><thead><tr><th>Judul</th><th>Jenis Surat</th><th>Dibuat</th><th>PDF</th><th>Aksi</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.Judul)}</td><td>${esc(r.Kategori)}</td><td>${esc(r.CreatedAt||'-')}</td><td>${r.FileUrl?`<a href="${esc(r.FileUrl)}" target="_blank" rel="noopener">Unduh PDF</a>`:'-'}</td><td>${writable?`<button class="btn secondary edit-doc" data-id="${esc(r.DokumenID)}">Edit</button>`:'Lihat'}</td></tr>`).join('')}</tbody></table>${rows.length?'':'<div class="empty">Belum ada surat dibuat.</div>'}</div>`;
    if(writable)$('#new-doc').onclick=()=>openDocumentEditor(null);
    document.querySelectorAll('.edit-doc').forEach(b=>b.onclick=()=>openDocumentEditor(rows.find(x=>x.DokumenID===b.dataset.id)));
  };
  const cached=readStore('rec_dokumen',null);
  draw((cached && Array.isArray(cached.items))?cached.items:[]);
  const res=await api('records.list',{module:'dokumen',page:1,limit:100},{fresh:!!cached});
  if(state.module!=='dokumen')return;
  writeStore('rec_dokumen',res);
  draw(res.items);
}
function openDocumentEditor(row){const back=document.createElement('div');back.className='modal-back';back.innerHTML=`<form class="modal" id="doc-form"><div class="modal-head"><h2>${row?'Edit':'Buat'} Dokumen Digital</h2><button type="button" class="btn ghost" id="close">Tutup</button></div><div class="form-grid"><label class="field">Jenis Surat *<select id="doc-template" name="kategori"><option>SURAT PERIZINAN</option><option>SURAT PEMANGGILAN</option><option>BERITA ACARA</option><option>SURAT KETERANGAN</option><option>LAINNYA</option></select></label><label class="field">Judul Surat *<input name="judul" required value="${esc(row?.Judul||'')}"></label><label class="field full">Isi Surat *<textarea name="isi" rows="18" required>${esc(row?.IsiSurat||'')}</textarea></label></div><div class="toolbar"><span class="muted">Isi surat dapat diedit sebelum PDF dibuat.</span><button class="btn">Simpan & Buat PDF</button></div></form>`;document.body.append(back);$('#close',back).onclick=()=>back.remove();const sel=$('#doc-template',back),area=$('textarea[name=isi]',back);if(row)sel.value=row.Kategori;else area.value=templates[sel.value]||'';sel.onchange=()=>{if(!row)area.value=templates[sel.value]||'';};$('#doc-form',back).onsubmit=async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.currentTarget).entries());try{await api('documents.generate',{...f,id:row?.DokumenID||''});writeStore('rec_dokumen',null);back.remove();toast('Surat PDF berhasil dibuat');loadModule();}catch(err){toast(err.message);}};}

async function start(){
  applyTheme();
  if(!state.token){loginView();return;}
  if(state.user){
    render();
    api('me',{},{fresh:true}).then(u=>{state.user=u;writeStore('user',u);}).catch(()=>logoutLocal());
    return;
  }
  try{
    state.user=await api('me');
    writeStore('user',state.user);
    render();
  }catch{
    logoutLocal();
  }
}
start();
