
function patrolIsoDay_(iso){const d=new Date(String(iso).slice(0,10)+'T00:00:00Z').getUTCDay();return d===0?7:d;}
function patrolDayName_(n){return ({'1':'SENIN','2':'SELASA','3':'RABU','4':'KAMIS','5':'JUMAT','6':'SABTU','7':'MINGGU'})[String(n)]||'';}
function patrolDayNumber_(name){const map={SENIN:1,SELASA:2,RABU:3,KAMIS:4,JUMAT:5,SABTU:6,MINGGU:7};return map[String(name||'').toUpperCase()]||0;}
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
function patrolList_(u,p){
  requirePermission_(u,'patroli.read');
  const year=Number(p.year)||Number(Utilities.formatDate(now_(),APP_TZ_(),'yyyy'));
  const month=p.month?Number(p.month):0, day=p.day?Number(p.day):0;
  // Normalisasi status, hari, dan tanggal agar data sheet yang tersimpan sebagai
  // "Aktif", "senin", atau tanggal dd/MM/yyyy tetap terbaca.
  const templates=rows_('JadwalPatroli').filter(x=>{
    const status=String(x.Status||'').trim().toUpperCase();
    return (!status||status==='AKTIF') && patrolDayNumber_(String(x.Hari||'').trim())>0;
  });
  const schedules=[];
  const fromMonth=month||1,toMonth=month||12;
  templates.forEach(t=>{
    const weekday=patrolDayNumber_(String(t.Hari||'').trim());
    const anchor=patrolDateIso_(t.Tanggal);
    if(!weekday||!anchor)return;
    for(let mo=fromMonth;mo<=toMonth;mo++){
      const last=new Date(Date.UTC(year,mo,0)).getUTCDate();
      for(let dd=1;dd<=last;dd++){
        const iso=String(year)+'-'+String(mo).padStart(2,'0')+'-'+String(dd).padStart(2,'0');
        if(patrolIsoDay_(iso)!==weekday||iso<anchor||(day&&dd!==day))continue;
        schedules.push({...t,Tanggal:iso,Hari:patrolDayName_(weekday),TemplateTanggal:anchor});
      }
    }
  });
  let attendance=rows_('KehadiranPatroli').filter(x=>{
    const dt=patrolDateIso_(x.TanggalJadwal||x.TanggalAbsen), a=dt.split('-');
    return Number(a[0])===year&&(!month||Number(a[1])===month)&&(!day||Number(a[2])===day);
  });
  if(u.Role==='PETUGAS_PATROLI'){
    schedules.splice(0,schedules.length,...schedules.filter(x=>String(x.PetugasIDs||x.PetugasID||'').split(',').map(v=>v.trim()).includes(u.UserID)));
    attendance=attendance.filter(x=>x.PetugasID===u.UserID);
  }
  schedules.sort((a,b)=>a.Tanggal.localeCompare(b.Tanggal));
  return {schedules:schedules.reverse(),attendance:attendance.reverse(),templateCount:templates.length};
}
function APP_TZ_(){return props_().getProperty('APP_TIMEZONE')||'Asia/Jakarta';}
function patrolCreate_(u,p){
  requirePermission_(u,'patroli.create');
  requireFields_(p,['tanggal','hari','jamMulai','area']);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(String(p.tanggal)))throw new Error('Format tanggal mulai berlaku tidak valid.');
  const dayNum=Number(p.hari);
  if(dayNum<1||dayNum>7||patrolIsoDay_(p.tanggal)!==dayNum)throw new Error('Tanggal mulai berlaku harus sesuai dengan hari patroli yang dipilih.');
  // Jam selesai yang lebih kecil dari jam mulai berarti patroli melewati tengah malam.
  // Contoh 22:00–05:00 adalah rentang yang valid; jam yang sama tetap ditolak.
  if(p.jamSelesai && p.jamSelesai===p.jamMulai)throw new Error('Jam selesai tidak boleh sama dengan jam mulai.');
  const hari=patrolDayName_(dayNum);
  if(rows_('JadwalPatroli').some(x=>x.Status==='AKTIF'&&String(x.Hari)===hari))throw new Error('Jadwal untuk hari '+hari+' sudah ada. Gunakan Atur Regu untuk mengubahnya.');
  let ids=Array.isArray(p.petugasIds)?[...new Set(p.petugasIds.map(x=>clean_(x,100)).filter(Boolean))]:[];
  if(!ids.length)throw new Error('Pilih minimal satu petugas patroli.');
  const active=rows_('Users').filter(x=>x.Role==='PETUGAS_PATROLI'&&x.Status==='AKTIF');
  const selected=ids.map(id=>active.find(x=>x.UserID===id));if(selected.some(x=>!x))throw new Error('Ada petugas yang tidak aktif atau tidak ditemukan.');
  const names=selected.map(x=>x.Nama), id=id_('JAD');
  const rec={JadwalID:id,NamaJadwal:clean_(p.namaJadwal||('Patroli '+hari),150),Tanggal:clean_(p.tanggal,10),Hari:hari,JamMulai:clean_(p.jamMulai,5),JamSelesai:clean_(p.jamSelesai,5),Area:clean_(p.area,200),PetugasID:ids[0],NamaPetugas:names.join(', '),PetugasIDs:ids.join(','),NamaPetugasGrup:names.join(', '),Catatan:clean_(p.catatan,1000),DibuatOleh:u.UserID,CreatedAt:iso_(),Status:String(p.status||'AKTIF').toUpperCase()==='NONAKTIF'?'NONAKTIF':'AKTIF'};
  append_('JadwalPatroli',rec);audit_(u,'CREATE','JadwalPatroli',id,'Membuat jadwal mingguan '+hari+' untuk '+names.join(', '));return {id:id,hari:hari,jumlahPetugas:ids.length};
}
function patrolUpdate_(u,p){
  requirePermission_(u,'patroli.create');requireFields_(p,['id','tanggal','hari','jamMulai','area']);
  const old=getById_('JadwalPatroli','JadwalID',p.id);if(!old||old.Status!=='AKTIF')throw new Error('Jadwal patroli tidak ditemukan atau tidak aktif.');
  const dayNum=Number(p.hari);
  if(dayNum<1||dayNum>7||patrolIsoDay_(p.tanggal)!==dayNum)throw new Error('Tanggal mulai berlaku harus sesuai dengan hari patroli yang dipilih.');
  // Jam selesai lebih kecil dari jam mulai berarti patroli melewati tengah malam (mis. 22:00–05:00).
  if(p.jamSelesai&&p.jamSelesai===p.jamMulai)throw new Error('Jam selesai tidak boleh sama dengan jam mulai.');
  const hari=patrolDayName_(dayNum);
  if(rows_('JadwalPatroli').some(x=>x.Status==='AKTIF'&&x.JadwalID!==p.id&&String(x.Hari)===hari))throw new Error('Jadwal untuk hari '+hari+' sudah ada.');
  let ids=Array.isArray(p.petugasIds)?[...new Set(p.petugasIds.map(x=>clean_(x,100)).filter(Boolean))]:[];if(!ids.length)throw new Error('Pilih minimal satu petugas patroli.');
  const active=rows_('Users').filter(x=>x.Role==='PETUGAS_PATROLI'&&x.Status==='AKTIF'),selected=ids.map(id=>active.find(x=>x.UserID===id));if(selected.some(x=>!x))throw new Error('Ada petugas yang tidak aktif atau tidak ditemukan.');
  const names=selected.map(x=>x.Nama);
  updateById_('JadwalPatroli','JadwalID',p.id,{NamaJadwal:clean_(p.namaJadwal||old.NamaJadwal||('Patroli '+hari),150),Tanggal:clean_(p.tanggal,10),Hari:hari,JamMulai:clean_(p.jamMulai,5),JamSelesai:clean_(p.jamSelesai,5),Area:clean_(p.area,200),PetugasID:ids[0],NamaPetugas:names.join(', '),PetugasIDs:ids.join(','),NamaPetugasGrup:names.join(', '),Catatan:clean_(p.catatan,1000),Status:String(p.status||'AKTIF').toUpperCase()==='NONAKTIF'?'NONAKTIF':'AKTIF',UpdatedAt:iso_()});
  audit_(u,'UPDATE','JadwalPatroli',p.id,'Memperbarui regu mingguan '+hari+': '+names.join(', '));return {id:p.id,hari:hari,jumlahPetugas:ids.length,updated:true};
}
function patrolAttend_(u,p){
  requirePermission_(u,'patroli.attend');return withLock_(()=>{
    requireFields_(p,['jadwalId','tanggalJadwal','fotoBase64']);
    const sch=getById_('JadwalPatroli','JadwalID',p.jadwalId);if(!sch||sch.Status!=='AKTIF')throw new Error('Jadwal patroli tidak ditemukan atau tidak aktif.');
    const assigned=String(sch.PetugasIDs||sch.PetugasID||'').split(',').filter(Boolean);if(!assigned.includes(u.UserID))throw new Error('Kamu tidak terdaftar dalam regu pada hari patroli ini.');
    const today=Utilities.formatDate(now_(),APP_TZ_(),'yyyy-MM-dd');if(String(p.tanggalJadwal)!==today)throw new Error('Absensi hanya dapat dilakukan pada tanggal jadwal patroli.');
    const weekday=patrolIsoDay_(today);
    if(weekday!==patrolDayNumber_(sch.Hari)||today<String(sch.Tanggal).slice(0,10))throw new Error('Jadwal regu tidak berlaku pada tanggal ini.');
    if(rows_('KehadiranPatroli').some(x=>x.JadwalID===sch.JadwalID&&x.PetugasID===u.UserID&&String(x.TanggalJadwal||x.TanggalAbsen).slice(0,10)===today))throw new Error('Kamu sudah absen untuk jadwal patroli hari ini.');
    const data=String(p.fotoBase64),match=data.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);if(!match)throw new Error('Foto selfie tidak valid.');if(match[2].length>7000000)throw new Error('Ukuran foto terlalu besar.');
    const bytes=Utilities.base64Decode(match[2]),blob=Utilities.newBlob(bytes,match[1],'selfie-patroli-'+u.UserID+'.jpg'),folderId=props_().getProperty('DRIVE_ROOT_FOLDER_ID'),folder=folderId?DriveApp.getFolderById(folderId):null,file=folder?folder.createFile(blob):DriveApp.createFile(blob);
    const now=now_(),date=Utilities.formatDate(now,APP_TZ_(),'yyyy-MM-dd'),time=Utilities.formatDate(now,APP_TZ_(),'HH:mm:ss'),id=id_('KHP');
    append_('KehadiranPatroli',{KehadiranID:id,JadwalID:sch.JadwalID,PetugasID:u.UserID,NamaPetugas:u.Nama,TanggalJadwal:today,TanggalAbsen:date,JamAbsen:time,FotoFileId:file.getId(),FotoUrl:file.getUrl(),Catatan:clean_(p.catatan,500),CreatedAt:iso_(now)});
    audit_(u,'ATTEND','JadwalPatroli',sch.JadwalID,'Absen patroli '+sch.Hari+' pada '+today);return {id:id,fotoUrl:file.getUrl(),tanggal:date,jam:time};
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
  return rows_('Evaluasi').filter(x=>{const targets=String(x.TargetRoles||'').split(',').filter(Boolean);return role==='SUPER_ADMIN'||targets.includes('ALL')||targets.includes(role);}).reverse();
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
  return rows_('Pemberitahuan').filter(x=>(u.Role==='SUPER_ADMIN'||u.Role==='ADMIN_KEAMANAN')||String(x.Status||'AKTIF').toUpperCase()==='AKTIF').sort((a,b)=>String(b.CreatedAt).localeCompare(String(a.CreatedAt)));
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
