function patrolIsoDay_(iso){
  const p=String(iso).slice(0,10).split('-').map(Number);
  return String(new Date(Date.UTC(p[0],p[1]-1,p[2],12)).getUTCDay()||7);
}
function patrolDayName_(n){
  return ({'1':'SENIN','2':'SELASA','3':'RABU','4':'KAMIS','5':'JUMAT','6':'SABTU','7':'MINGGU'})[String(n)]||'';
}
function patrolDayNumber_(name){
  const map={SENIN:1,SELASA:2,RABU:3,KAMIS:4,JUMAT:5,SABTU:6,MINGGU:7};
  return map[String(name||'').trim().toUpperCase()]||0;
}
function patrolNormalizeDays_(rawDays, fallbackHari){
  let list=[];
  if(Array.isArray(rawDays)) list=rawDays.map(x=>String(x).trim());
  else if(rawDays!==undefined && rawDays!==null && String(rawDays).trim()!==''){
    list=String(rawDays).split(',').map(x=>x.trim());
  }
  const nums=[];
  list.forEach(item=>{
    if(/^[1-7]$/.test(item)) nums.push(item);
    else {
      const n=patrolDayNumber_(item);
      if(n) nums.push(String(n));
    }
  });
  if(!nums.length && fallbackHari){
    String(fallbackHari).split(',').forEach(part=>{
      const t=part.trim();
      if(/^[1-7]$/.test(t)) nums.push(t);
      else {
        const n=patrolDayNumber_(t);
        if(n) nums.push(String(n));
      }
    });
  }
  return [...new Set(nums)].sort((a,b)=>Number(a)-Number(b));
}
function patrolDaysLabel_(dayNums){
  if(dayNums.length===7) return 'Setiap Hari (Senin – Minggu)';
  return dayNums.map(d=>{
    const nm=patrolDayName_(d);
    return nm ? nm.charAt(0)+nm.slice(1).toLowerCase() : d;
  }).join(', ');
}
function patrolTimeStr_(val){
  const raw=String(val==null?'':val).trim();
  if(!raw) return '';
  const m=raw.match(/(?:T|^)(\d{2}):(\d{2})(?::\d{2})?/);
  return m ? (m[1]+':'+m[2]) : raw.slice(0,5);
}
function patrolDateIso_(value){
  if(value instanceof Date && !isNaN(value.getTime()))return Utilities.formatDate(value,APP_TZ_(),'yyyy-MM-dd');
  const s=String(value||'').trim();
  if(!s)return '';
  let m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if(m)return m[1]+'-'+String(m[2]).padStart(2,'0')+'-'+String(m[3]).padStart(2,'0');
  m=s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);
  if(m)return m[3]+'-'+String(m[2]).padStart(2,'0')+'-'+String(m[1]).padStart(2,'0');
  const d=new Date(s);
  return isNaN(d.getTime())?'':Utilities.formatDate(d,APP_TZ_(),'yyyy-MM-dd');
}
function patrolSessionDate_(schedule, now){
  const ref = now || now_();
  const today = Utilities.formatDate(ref, APP_TZ_(), 'yyyy-MM-dd');
  const time = Utilities.formatDate(ref, APP_TZ_(), 'HH:mm');
  const start = patrolTimeStr_(schedule.JamMulai);
  const end = patrolTimeStr_(schedule.JamSelesai);
  if(start && end && start > end && time <= end){
    const prev = new Date(ref.getTime() - 86400000);
    return Utilities.formatDate(prev, APP_TZ_(), 'yyyy-MM-dd');
  }
  return today;
}
function patrolRunsOn_(schedule, dateIso){
  const status = String(schedule.Status||'AKTIF').trim().toUpperCase();
  if(status !== 'AKTIF') return false;
  const days = patrolNormalizeDays_(schedule.HariAktif, schedule.Hari);
  if(!days.length) return false;
  return days.includes(patrolIsoDay_(dateIso));
}
function activePatrolOfficers_(){
  return rows_('Users').filter(x=>String(x.Role||'').toUpperCase()==='PETUGAS_PATROLI' && String(x.Status||'').toUpperCase()==='AKTIF');
}
function patrolParsedStatus_(catatan){
  const s=String(catatan||'').trim();
  const m=s.match(/^\[(HADIR|IZIN|SAKIT)\]\s*(.*)$/i);
  if(m) return { status: m[1].toUpperCase(), note: m[2] || '' };
  return { status: 'HADIR', note: s };
}
function patrolList_(u,p){
  requirePermission_(u,'patroli.read');
  const year=Number(p.year)||Number(Utilities.formatDate(now_(),APP_TZ_(),'yyyy'));
  const month=p.month?Number(p.month):0, day=p.day?Number(p.day):0;
  const officers=activePatrolOfficers_().map(x=>({userId:x.UserID,nama:x.Nama}));
  const templates=rows_('JadwalPatroli').map(x=>{
    const days=patrolNormalizeDays_(x.HariAktif, x.Hari);
    return {
      ...x,
      JamMulai: patrolTimeStr_(x.JamMulai),
      JamSelesai: patrolTimeStr_(x.JamSelesai),
      HariAktif: days.join(','),
      HariLabel: patrolDaysLabel_(days),
      Status: String(x.Status||'AKTIF').trim().toUpperCase(),
      petugas: officers
    };
  });
  const activeTemplates=templates.filter(x=>x.Status==='AKTIF' && x.HariAktif!=='');
  const schedules=[];
  const fromMonth=month||1, toMonth=month||12;
  activeTemplates.forEach(t=>{
    const daySet=new Set(String(t.HariAktif).split(',').filter(Boolean));
    for(let mo=fromMonth;mo<=toMonth;mo++){
      const last=new Date(Date.UTC(year,mo,0)).getUTCDate();
      for(let dd=1;dd<=last;dd++){
        if(day && dd!==day) continue;
        const iso=String(year)+'-'+String(mo).padStart(2,'0')+'-'+String(dd).padStart(2,'0');
        const wd=patrolIsoDay_(iso);
        if(!daySet.has(wd)) continue;
        schedules.push({...t, Tanggal:iso, Hari:patrolDayName_(wd)});
      }
    }
  });
  let attendance=rows_('KehadiranPatroli').filter(x=>{
    const dt=patrolDateIso_(x.TanggalJadwal||x.TanggalAbsen), a=dt.split('-');
    return Number(a[0])===year&&(!month||Number(a[1])===month)&&(!day||Number(a[2])===day);
  }).map(x=>{
    const parsed=patrolParsedStatus_(x.Catatan);
    return {
      ...x,
      TanggalSesi: patrolDateIso_(x.TanggalJadwal||x.TanggalAbsen),
      StatusKehadiran: parsed.status,
      KeteranganBersih: parsed.note
    };
  });
  if(u.Role==='PETUGAS_PATROLI') attendance=attendance.filter(x=>String(x.PetugasID)===String(u.UserID));
  schedules.sort((a,b)=>a.Tanggal.localeCompare(b.Tanggal) || String(a.JamMulai).localeCompare(String(b.JamMulai)));
  return {
    templates: templates.slice().reverse(),
    schedules: schedules.reverse(),
    attendance: attendance.slice().reverse(),
    templateCount: activeTemplates.length,
    totalOfficers: officers.length
  };
}
function patrolToday_(u){
  requirePermission_(u,'patroli.read');
  const now=now_();
  const userAtt=rows_('KehadiranPatroli').filter(a=>String(a.PetugasID)===String(u.UserID));
  const list=rows_('JadwalPatroli').filter(s=>String(s.Status||'AKTIF').trim().toUpperCase()==='AKTIF').map(s=>{
    const sessionDate=patrolSessionDate_(s,now);
    if(!patrolRunsOn_(s,sessionDate)) return null;
    const days=patrolNormalizeDays_(s.HariAktif,s.Hari);
    const att=userAtt.find(a=>String(a.JadwalID)===String(s.JadwalID) && patrolDateIso_(a.TanggalJadwal||a.TanggalAbsen)===sessionDate) || null;
    const parsed=att?patrolParsedStatus_(att.Catatan):null;
    return {
      ...s,
      JamMulai: patrolTimeStr_(s.JamMulai),
      JamSelesai: patrolTimeStr_(s.JamSelesai),
      HariAktif: days.join(','),
      HariLabel: patrolDaysLabel_(days),
      sessionDate: sessionDate,
      ditugaskan: true,
      absensi: att ? {
        ...att,
        StatusKehadiran: parsed.status,
        KeteranganBersih: parsed.note
      } : null
    };
  }).filter(Boolean);
  list.sort((a,b)=>String(a.JamMulai).localeCompare(String(b.JamMulai)));
  return list;
}
function patrolDashboard_(u,p){
  requirePermission_(u,'patroli.read');
  const now=now_();
  const date=patrolDateIso_(p.date||Utilities.formatDate(now,APP_TZ_(),'yyyy-MM-dd'));
  const officers=activePatrolOfficers_();
  const schedules=rows_('JadwalPatroli').filter(s=>patrolRunsOn_(s,date)).map(s=>({
    ...s,
    JamMulai: patrolTimeStr_(s.JamMulai),
    JamSelesai: patrolTimeStr_(s.JamSelesai),
    HariLabel: patrolDaysLabel_(patrolNormalizeDays_(s.HariAktif,s.Hari))
  }));
  const abs=rows_('KehadiranPatroli').filter(x=>patrolDateIso_(x.TanggalJadwal||x.TanggalAbsen)===date);
  const attByKey=new Map(abs.map(x=>[String(x.PetugasID)+'|'+String(x.JadwalID),x]));
  const rows=[];
  let hadir=0, izin=0, sakit=0, belumAbsen=0;
  schedules.forEach(s=>{
    officers.forEach(off=>{
      const a=attByKey.get(String(off.UserID)+'|'+String(s.JadwalID))||null;
      const parsed=a?patrolParsedStatus_(a.Catatan):null;
      const statusKehadiran=a?(parsed.status||'HADIR'):'BELUM_ABSEN';
      if(statusKehadiran==='HADIR') hadir++;
      else if(statusKehadiran==='IZIN') izin++;
      else if(statusKehadiran==='SAKIT') sakit++;
      else belumAbsen++;
      rows.push({
        kehadiranId: a?a.KehadiranID:'',
        userId: off.UserID,
        namaPetugas: off.Nama,
        jadwalId: s.JadwalID,
        namaJadwal: s.NamaJadwal||('Patroli '+(s.Hari||'')),
        area: s.Area||'-',
        jamAbsen: a&&a.JamAbsen?String(a.JamAbsen).slice(0,5):'-',
        statusKehadiran: statusKehadiran,
        fotoUrl: a?a.FotoUrl||'':'',
        keterangan: parsed?parsed.note:''
      });
    });
  });
  return {
    date: date,
    totalPetugas: officers.length,
    totalSesi: schedules.length,
    hadir: hadir,
    izin: izin,
    sakit: sakit,
    belumAbsen: belumAbsen,
    rows: rows,
    schedules: schedules
  };
}
function patrolCreate_(u,p){
  requirePermission_(u,'patroli.create');
  requireFields_(p,['namaJadwal','jamMulai','jamSelesai']);
  const name=clean_(p.namaJadwal,150);
  const start=patrolTimeStr_(p.jamMulai);
  const end=patrolTimeStr_(p.jamSelesai);
  if(!name||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(start)||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(end))throw new Error('Nama jadwal dan jam mulai/selesai wajib valid.');
  if(end===start)throw new Error('Jam selesai tidak boleh sama dengan jam mulai.');
  const days=patrolNormalizeDays_(p.hariAktif, p.hari);
  if(!days.length)throw new Error('Pilih minimal satu hari aktif.');
  const tolerance=Math.max(0,Math.min(240,Number(p.toleransi||0)));
  const status=String(p.status||'AKTIF').toUpperCase()==='NONAKTIF'?'NONAKTIF':'AKTIF';
  const area=clean_(p.area||'Seluruh area pondok',200);
  const hariPrimary=days.length===1?patrolDayName_(days[0]):days.map(d=>patrolDayName_(d)).join(',');
  const id=id_('JAD'), today=Utilities.formatDate(now_(),APP_TZ_(),'yyyy-MM-dd');
  const rec={
    JadwalID:id,
    NamaJadwal:name,
    Tanggal:today,
    Hari:hariPrimary,
    HariAktif:days.join(','),
    BatasTerlambatMenit:tolerance,
    JamMulai:start,
    JamSelesai:end,
    Area:area,
    PetugasID:'',
    NamaPetugas:'',
    PetugasIDs:'',
    NamaPetugasGrup:'',
    Catatan:clean_(p.catatan,1000),
    DibuatOleh:u.UserID,
    CreatedAt:iso_(),
    Status:status
  };
  append_('JadwalPatroli',rec);
  audit_(u,'CREATE','JadwalPatroli',id,'Membuat jadwal patroli '+name);
  return {id:id,hariAktif:days.join(',')};
}
function patrolUpdate_(u,p){
  requirePermission_(u,'patroli.create');
  requireFields_(p,['id','namaJadwal','jamMulai','jamSelesai']);
  const old=getById_('JadwalPatroli','JadwalID',p.id);
  if(!old)throw new Error('Jadwal patroli tidak ditemukan.');
  const name=clean_(p.namaJadwal,150);
  const start=patrolTimeStr_(p.jamMulai);
  const end=patrolTimeStr_(p.jamSelesai);
  if(!name||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(start)||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(end))throw new Error('Nama jadwal dan jam mulai/selesai wajib valid.');
  if(end===start)throw new Error('Jam selesai tidak boleh sama dengan jam mulai.');
  const days=patrolNormalizeDays_(p.hariAktif, p.hari || old.HariAktif || old.Hari);
  if(!days.length)throw new Error('Pilih minimal satu hari aktif.');
  const tolerance=Math.max(0,Math.min(240,Number(p.toleransi!==undefined?p.toleransi:(old.BatasTerlambatMenit||0))));
  const status=String(p.status||'AKTIF').toUpperCase()==='NONAKTIF'?'NONAKTIF':'AKTIF';
  const area=clean_(p.area!==undefined?p.area:(old.Area||'Seluruh area pondok'),200);
  const hariPrimary=days.length===1?patrolDayName_(days[0]):days.map(d=>patrolDayName_(d)).join(',');
  updateById_('JadwalPatroli','JadwalID',p.id,{
    NamaJadwal:name,
    Hari:hariPrimary,
    HariAktif:days.join(','),
    BatasTerlambatMenit:tolerance,
    JamMulai:start,
    JamSelesai:end,
    Area:area,
    Catatan:clean_(p.catatan!==undefined?p.catatan:old.Catatan,1000),
    Status:status,
    UpdatedAt:iso_()
  });
  audit_(u,'UPDATE','JadwalPatroli',p.id,'Memperbarui jadwal patroli '+name);
  return {id:p.id,hariAktif:days.join(','),updated:true};
}
function patrolAttend_(u,p){
  requirePermission_(u,'patroli.attend');return withLock_(()=>{
    requireFields_(p,['jadwalId','fotoBase64']);
    const sch=getById_('JadwalPatroli','JadwalID',p.jadwalId);
    if(!sch||String(sch.Status||'').toUpperCase()!=='AKTIF')throw new Error('Jadwal patroli tidak ditemukan atau tidak aktif.');
    if(String(u.Role||'').toUpperCase()!=='PETUGAS_PATROLI'||String(u.Status||'').toUpperCase()!=='AKTIF')throw new Error('Hanya Petugas Patroli aktif yang dapat melakukan absensi.');
    const now=now_();
    const sessionDate=patrolSessionDate_(sch,now);
    if(p.tanggalJadwal && patrolDateIso_(p.tanggalJadwal)!==sessionDate)throw new Error('Absensi hanya dapat dilakukan pada tanggal sesi jadwal patroli ('+sessionDate+').');
    if(!patrolRunsOn_(sch,sessionDate))throw new Error('Jadwal patroli tidak berlaku pada hari ini.');
    const status=String(p.status||'HADIR').trim().toUpperCase();
    if(!['HADIR','IZIN','SAKIT'].includes(status))throw new Error('Status kehadiran tidak valid.');
    if(rows_('KehadiranPatroli').some(x=>String(x.JadwalID)===String(sch.JadwalID)&&String(x.PetugasID)===String(u.UserID)&&patrolDateIso_(x.TanggalJadwal||x.TanggalAbsen)===sessionDate))throw new Error('Anda sudah melakukan absensi untuk jadwal ini pada tanggal '+sessionDate+'. Absensi hanya dapat dilakukan satu kali.');
    const data=String(p.fotoBase64),match=data.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
    if(!match)throw new Error('Foto selfie tidak valid.');
    if(match[2].length>7000000)throw new Error('Ukuran foto terlalu besar.');
    const rawNote=clean_(p.catatan,500);
    const storedNote=status==='HADIR'?rawNote:('['+status+']'+(rawNote?' '+rawNote:''));
    const bytes=Utilities.base64Decode(match[2]),blob=Utilities.newBlob(bytes,match[1],'selfie-patroli-'+u.UserID+'_'+Date.now()+'.jpg'),folderId=props_().getProperty('DRIVE_ROOT_FOLDER_ID'),folder=folderId?DriveApp.getFolderById(folderId):null,file=folder?folder.createFile(blob):DriveApp.createFile(blob);
    const date=Utilities.formatDate(now,APP_TZ_(),'yyyy-MM-dd'),time=Utilities.formatDate(now,APP_TZ_(),'HH:mm:ss'),id=id_('KHP');
    append_('KehadiranPatroli',{
      KehadiranID:id,
      JadwalID:sch.JadwalID,
      PetugasID:u.UserID,
      NamaPetugas:u.Nama,
      TanggalJadwal:sessionDate,
      TanggalAbsen:date,
      JamAbsen:time,
      FotoFileId:file.getId(),
      FotoUrl:file.getUrl(),
      Catatan:storedNote,
      CreatedAt:iso_(now)
    });
    audit_(u,'ATTEND','JadwalPatroli',sch.JadwalID,'Absen patroli '+status+' '+(sch.NamaJadwal||sch.Hari)+' pada '+sessionDate);
    return {id:id,status:status,fotoUrl:file.getUrl(),tanggal:sessionDate,jam:time};
  });
}
function htmlEsc_(v){return String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
function createPdf_(title,bodyHtml,filename){
  const html='<html><head><meta charset="utf-8"><style>body{font-family:Arial,sans-serif;color:#172b2b;font-size:12pt;line-height:1.55;margin:36px}h1{text-align:center;font-size:16pt;margin-bottom:4px}.muted{text-align:center;font-size:9pt;color:#566}</style></head><body>'+bodyHtml+'</body></html>';
  const blob=Utilities.newBlob(html,'text/html','document.html').getAs(MimeType.PDF).setName(filename||'dokumen-aluzlah.pdf');
  const folderId=props_().getProperty('DRIVE_ROOT_FOLDER_ID');
  const file=folderId?DriveApp.getFolderById(folderId).createFile(blob):DriveApp.createFile(blob);
  return {id:file.getId(),url:file.getUrl(),name:file.getName()};
}
function generateIzinInvoiceById_(u,p){
  requirePermission_(u,'izin.read');
  const id=clean_(p.id,100), row=getById_('Perizinan','IzinID',id);
  if(!row)throw new Error('Data perizinan tidak ditemukan.');
  return generateIzinInvoice_(u,row,id);
}
function generateIzinInvoice_(u,r,id){
  const rows=[['Nomor Referensi',id],['Nama Santri',r.NamaSantri],['ID Santri',r.SantriID||'-'],['Jenis Perizinan',r.JenisIzin],['Alasan',r.Alasan||'-'],['Tanggal Mulai',r.TanggalMulai],['Tanggal Selesai',r.TanggalSelesai],['Jam Keluar',r.JamKeluar||'-'],['Jam Kembali',r.JamKembali||'-'],['Status',r.Status||'AKTIF'],['Disetujui Oleh',r.DisetujuiOleh||u.Nama]];
  const body='<div style="display:flex;justify-content:space-between;align-items:start"><div><h1 style="text-align:left">AL-UZLAH</h1><p>ADMINISTRASI KEAMANAN PESANTREN</p></div><div style="text-align:right"><h2>BUKTI PERIZINAN</h2><b>'+htmlEsc_(id)+'</b></div></div><hr><p>Rincian bukti perizinan santri.</p><table style="width:100%;border-collapse:collapse">'+rows.map((x,i)=>'<tr style="'+(i%2?'background:#f1f6f5':'')+'"><td style="padding:9px;border:1px solid #dce7e5;width:34%"><b>'+htmlEsc_(x[0])+'</b></td><td style="padding:9px;border:1px solid #dce7e5">'+htmlEsc_(x[1])+'</td></tr>').join('')+'</table><div style="margin-top:54px;width:260px;margin-left:auto;text-align:center;line-height:1.5"><div>Penanggung Jawab</div><div style="height:92px"></div><div style="font-weight:bold;text-decoration:underline">Kepala Bidang Keamanan</div></div><p style="margin-top:28px;font-size:9pt;color:#667">Dokumen dibuat otomatis oleh Sistem Keamanan Al-Uzlah berdasarkan data perizinan tersimpan.</p>';
  const html='<html><head><meta charset="utf-8"><style>body{font-family:Arial,sans-serif;color:#172b2b;font-size:12pt;line-height:1.55;margin:36px}h1{text-align:center;font-size:16pt;margin-bottom:4px}</style></head><body>'+body+'</body></html>';
  const blob=Utilities.newBlob(html,'text/html','invoice.html').getAs(MimeType.PDF).setName('Bukti-Perizinan-'+id+'.pdf');
  const dataUrl='data:application/pdf;base64,'+Utilities.base64Encode(blob.getBytes());
  return {dataUrl:dataUrl,name:blob.getName(),mimeType:'application/pdf',previewHtml:body};
}
function generateDocument_(u,p){
  const isUpdate=!!p.id;
  requirePermission_(u,'dokumen.'+(isUpdate?'update':'create'));
  requireFields_(p,['judul','kategori','isi']);
  const title=clean_(p.judul,180), category=clean_(p.kategori,80), content=String(p.isi).slice(0,30000);
  const safe=content.split(/\n{2,}/).map(x=>'<p>'+htmlEsc_(x).replace(/\n/g,'<br>')+'</p>').join('');
  const pdf=createPdf_(title,'<h1>PONDOK PESANTREN AL-UZLAH</h1><p class="muted">'+htmlEsc_(category.toUpperCase())+'</p><hr>'+safe,'Dokumen-'+title.replace(/[^a-z0-9-]/gi,'-')+'.pdf');
  let id;
  const data={Judul:title,Kategori:category,Deskripsi:'Dokumen dibuat dari editor surat digital.',DriveFileId:pdf.id,FileUrl:pdf.url,AksesRole:'ADMIN_KEAMANAN,SUPER_ADMIN,PIMPINAN',UploadedBy:u.UserID,IsiSurat:content};
  if(isUpdate){id=clean_(p.id,100);if(!getById_('Dokumen','DokumenID',id))throw new Error('Dokumen tidak ditemukan.');data.UpdatedAt=iso_();updateById_('Dokumen','DokumenID',id,data);}
  else{id=id_('DOC');data.DokumenID=id;data.CreatedAt=iso_();append_('Dokumen',data);}
  audit_(u,isUpdate?'UPDATE':'CREATE','Dokumen',id,'Membuat/memperbarui dokumen PDF '+title);
  return {id:id,...pdf};
}
function patrolUsers_(u){
  requirePermission_(u,'patroli.create');
  return rows_('Users').filter(x=>x.Role==='PETUGAS_PATROLI'&&x.Status==='AKTIF').map(x=>({userId:x.UserID,nama:x.Nama}));
}

function authorizeDriveAccess(){const folder=DriveApp.getRootFolder();return 'Akses Google Drive aktif: '+folder.getName();}

function evaluationList_(u){
  requirePermission_(u,'evaluasi.read');
  const role=u.Role;
  return rows_('Evaluasi').filter(x=>{const targets=String(x.TargetRoles||'').split(',').filter(Boolean);return role==='SUPER_ADMIN'||targets.includes('ALL')||targets.includes(role);}).slice().reverse();
}
function evaluationCreate_(u,p){
  if(u.Role!=='SUPER_ADMIN')throw new Error('Hanya Super Admin yang dapat menulis evaluasi.');
  requireFields_(p,['judul','isi']);
  let roles=Array.isArray(p.targetRoles)?p.targetRoles.map(x=>String(x)):[];
  const valid=['ADMIN_KEAMANAN','PETUGAS_PATROLI','PIMPINAN'];
  if(roles.includes('ALL'))roles=['ALL'];
  else roles=[...new Set(roles.filter(x=>valid.includes(x)))];
  if(!roles.length)throw new Error('Pilih minimal satu role penerima evaluasi.');
  const id=id_('EVL'), now=iso_();
  append_('Evaluasi',{EvaluasiID:id,Judul:clean_(p.judul,180),Isi:String(p.isi).slice(0,12000),TargetRoles:roles.join(','),DibuatOleh:u.UserID,NamaPembuat:u.Nama,CreatedAt:now,UpdatedAt:now});
  audit_(u,'CREATE','Evaluasi',id,'Membuat evaluasi untuk '+roles.join(', '));
  return {id:id};
}

function announcementsList_(u){
  requirePermission_(u,'pemberitahuan.read');
  return rows_('Pemberitahuan').filter(x=>(u.Role==='SUPER_ADMIN'||u.Role==='ADMIN_KEAMANAN')||String(x.Status||'AKTIF').toUpperCase()==='AKTIF').slice().sort((a,b)=>String(b.CreatedAt).localeCompare(String(a.CreatedAt)));
}
function announcementSave_(u,p){
  if(u.Role!=='SUPER_ADMIN'&&u.Role!=='ADMIN_KEAMANAN')throw new Error('Hanya Admin dan Super Admin yang dapat mengelola pemberitahuan.');
  const isUpdate=!!p.id;requireFields_(p,['judul','isi']);
  const data={Judul:clean_(p.judul,180),Isi:String(p.isi).slice(0,12000),Kategori:clean_(p.kategori||'Umum',80),TanggalMulai:clean_(p.tanggalMulai||'',10),TanggalSelesai:clean_(p.tanggalSelesai||'',10),Status:String(p.status||'AKTIF').toUpperCase()==='NONAKTIF'?'NONAKTIF':'AKTIF',UpdatedAt:iso_()};
  let id;
  if(isUpdate){id=clean_(p.id,100);if(!getById_('Pemberitahuan','PemberitahuanID',id))throw new Error('Pemberitahuan tidak ditemukan.');updateById_('Pemberitahuan','PemberitahuanID',id,data);}
  else{id=id_('INFO');data.PemberitahuanID=id;data.DibuatOleh=u.UserID;data.NamaPembuat=u.Nama;data.CreatedAt=iso_();append_('Pemberitahuan',data);}
  audit_(u,isUpdate?'UPDATE':'CREATE','Pemberitahuan',id,data.Judul);return {id:id};
}
function announcementDelete_(u,p){
  if(u.Role!=='SUPER_ADMIN'&&u.Role!=='ADMIN_KEAMANAN')throw new Error('Hanya Admin dan Super Admin yang dapat menghapus pemberitahuan.');
  if(!p.id||!deleteById_('Pemberitahuan','PemberitahuanID',p.id))throw new Error('Pemberitahuan tidak ditemukan.');
  audit_(u,'DELETE','Pemberitahuan',p.id,'Menghapus pemberitahuan');return {deleted:true};
}

function patrolPhoto_(u,p){
  requirePermission_(u,'patroli.read');
  const rec=getById_('KehadiranPatroli','KehadiranID',p.id);
  if(!rec) throw new Error('Bukti foto tidak ditemukan.');
  if(u.Role==='PETUGAS_PATROLI' && String(rec.PetugasID)!==String(u.UserID)) throw new Error('Anda tidak memiliki akses ke foto ini.');
  if(!rec.FotoFileId) throw new Error('File foto tidak tersedia.');
  const file=DriveApp.getFileById(rec.FotoFileId), blob=file.getBlob();
  return {dataUrl:'data:'+blob.getContentType()+';base64,'+Utilities.base64Encode(blob.getBytes()),name:file.getName()};
}
