
function patrolList_(u,p){
  requirePermission_(u,'patroli.read');
  const y=String(p.year||Utilities.formatDate(now_(),APP_TZ_(),'yyyy'));
  const m=String(p.month||'').padStart(2,'0');
  const d=String(p.day||'').padStart(2,'0');
  const prefix=y+(p.month?'-'+m:'')+(p.day?'-'+d:'');
  const matches=date=>{
    const parts=String(date||'').slice(0,10).split('-');
    return parts[0]===y && (!p.month || parts[1]===m) && (!p.day || parts[2]===d);
  };
  let schedules=rows_('JadwalPatroli').filter(x=>matches(x.Tanggal));
  let attendance=rows_('KehadiranPatroli').filter(x=>matches(x.TanggalAbsen));
  if(u.Role==='PETUGAS_PATROLI'){
    schedules=schedules.filter(x=>!x.PetugasID || x.PetugasID==='ALL' || x.PetugasID===u.UserID);
    attendance=attendance.filter(x=>x.PetugasID===u.UserID);
  }
  return {schedules:schedules.reverse(),attendance:attendance.reverse()};
}
function APP_TZ_(){return props_().getProperty('APP_TIMEZONE')||'Asia/Jakarta';}
function patrolCreate_(u,p){
  requirePermission_(u,'patroli.create');
  requireFields_(p,['tanggal','jamMulai','area','petugasId']);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(String(p.tanggal)))throw new Error('Format tanggal jadwal tidak valid.');
  if(p.jamSelesai && p.jamSelesai<=p.jamMulai)throw new Error('Jam selesai harus setelah jam mulai.');
  const target=p.petugasId==='ALL'?{UserID:'ALL',Nama:'Semua Petugas Patroli'}:rows_('Users').find(x=>x.UserID===p.petugasId && x.Role==='PETUGAS_PATROLI' && x.Status==='AKTIF');
  if(!target)throw new Error('Petugas patroli aktif tidak ditemukan.');
  const id=id_('JAD');
  const rec={JadwalID:id,Tanggal:clean_(p.tanggal,10),JamMulai:clean_(p.jamMulai,5),JamSelesai:clean_(p.jamSelesai,5),Area:clean_(p.area,200),PetugasID:target.UserID,NamaPetugas:target.Nama,Catatan:clean_(p.catatan,1000),DibuatOleh:u.UserID,CreatedAt:iso_(),Status:'AKTIF'};
  append_('JadwalPatroli',rec);audit_(u,'CREATE','JadwalPatroli',id,'Membuat jadwal patroli');
  return {id:id};
}
function patrolAttend_(u,p){
  requirePermission_(u,'patroli.attend');
  return withLock_(()=>{
  requireFields_(p,['jadwalId','fotoBase64']);
  const sch=getById_('JadwalPatroli','JadwalID',p.jadwalId);
  if(!sch || sch.Status!=='AKTIF')throw new Error('Jadwal patroli tidak ditemukan atau tidak aktif.');
  if(sch.PetugasID && sch.PetugasID!=='ALL' && sch.PetugasID!==u.UserID)throw new Error('Jadwal ini bukan untuk akun petugas kamu.');
  if(rows_('KehadiranPatroli').some(x=>x.JadwalID===sch.JadwalID && x.PetugasID===u.UserID))throw new Error('Kamu sudah absen untuk jadwal patroli ini.');
  const data=String(p.fotoBase64);
  const match=data.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if(!match)throw new Error('Foto selfie tidak valid. Gunakan JPG, PNG, atau WEBP.');
  if(match[2].length>7000000)throw new Error('Ukuran foto terlalu besar. Maksimal sekitar 5 MB.');
  const bytes=Utilities.base64Decode(match[2]);
  const blob=Utilities.newBlob(bytes,match[1],'selfie-patroli-'+u.UserID+'.jpg');
  const folderId=props_().getProperty('DRIVE_ROOT_FOLDER_ID');
  const folder=folderId?DriveApp.getFolderById(folderId):null;
  const file=folder?folder.createFile(blob):DriveApp.createFile(blob);
  const now=now_(), date=Utilities.formatDate(now,APP_TZ_(),'yyyy-MM-dd'), time=Utilities.formatDate(now,APP_TZ_(),'HH:mm:ss');
  const id=id_('KHP');
  append_('KehadiranPatroli',{KehadiranID:id,JadwalID:sch.JadwalID,PetugasID:u.UserID,NamaPetugas:u.Nama,TanggalAbsen:date,JamAbsen:time,FotoFileId:file.getId(),FotoUrl:file.getUrl(),Catatan:clean_(p.catatan,500),CreatedAt:iso_(now)});
  audit_(u,'ATTEND','JadwalPatroli',sch.JadwalID,'Absen patroli dengan foto selfie');
  return {id:id,fotoUrl:file.getUrl(),tanggal:date,jam:time};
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
function generateIzinLetter_(u,r,id){
  const html='<h1>PONDOK PESANTREN AL-UZLAH</h1><p class="muted">SURAT KETERANGAN PERIZINAN SANTRI</p><hr><p>Yang bertanda tangan di bawah ini menerangkan bahwa:</p><table><tr><td>Nama Santri</td><td>: '+htmlEsc_(r.NamaSantri)+'</td></tr><tr><td>ID Santri</td><td>: '+htmlEsc_(r.SantriID)+'</td></tr><tr><td>Jenis Izin</td><td>: '+htmlEsc_(r.JenisIzin)+'</td></tr><tr><td>Tanggal</td><td>: '+htmlEsc_(r.TanggalMulai)+' s.d. '+htmlEsc_(r.TanggalSelesai)+'</td></tr><tr><td>Jam Keluar</td><td>: '+htmlEsc_(r.JamKeluar||'-')+'</td></tr><tr><td>Jam Kembali</td><td>: '+htmlEsc_(r.JamKembali||'-')+'</td></tr><tr><td>Alasan</td><td>: '+htmlEsc_(r.Alasan||'-')+'</td></tr></table><p>Surat ini diterbitkan sebagai bukti pencatatan perizinan santri pada sistem keamanan Pondok Pesantren Al-Uzlah.</p><br><p style="text-align:right">Petugas Keamanan,<br><br><br><b>'+htmlEsc_(r.DisetujuiOleh||u.Nama)+'</b></p>';
  const pdf=createPdf_('Surat Perizinan',html,'Surat-Perizinan-'+id+'.pdf');
  updateById_('Perizinan','IzinID',id,{SuratFileId:pdf.id,SuratFileUrl:pdf.url});
  return pdf;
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
