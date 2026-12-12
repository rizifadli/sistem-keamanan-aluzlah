const MODULES_ = {
  santri:{table:'Santri',key:'SantriID',perm:'santri',fields:['NIS','Nama','Kelas','Asrama','Kamar','JenisKelamin','Status','KontakWali','Alamat'],required:['Nama','Kelas']},
  izin:{table:'Perizinan',key:'IzinID',perm:'izin',fields:['SantriID','NamaSantri','JenisIzin','Alasan','TanggalMulai','TanggalSelesai','JamKeluar','JamKembali','Status','DisetujuiOleh','Catatan'],required:['NamaSantri','JenisIzin','TanggalMulai','TanggalSelesai']},
  pelanggaran:{table:'Pelanggaran',key:'PelanggaranID',perm:'pelanggaran',fields:['SantriID','NamaSantri','Kategori','JenisPelanggaran','Deskripsi','Lokasi','Tanggal','Tingkat','Tindakan','Petugas','Status'],required:['NamaSantri','JenisPelanggaran','Tanggal']},
  patroli:{table:'Patroli',key:'PatroliID',perm:'patroli',fields:['PetugasID','NamaPetugas','Area','WaktuMulai','WaktuSelesai','Temuan','Tindakan','Status','Latitude','Longitude'],required:['Area','WaktuMulai']},
  dokumen:{table:'Dokumen',key:'DokumenID',perm:'dokumen',fields:['Judul','Kategori','Deskripsi','DriveFileId','FileUrl','AksesRole','IsiSurat'],required:['Judul','Kategori']}
};
function listRecords_(u,p,module){
  const m=MODULES_[module]; if(!m)throw new Error('Modul tidak dikenal.');
  requirePermission_(u,m.perm+'.read');
  let data=rows_(m.table).slice();
  if(p.q){const q=String(p.q).toLowerCase();data=data.filter(r=>Object.keys(r).some(k=>String(r[k]).toLowerCase().indexOf(q)>=0));}
  if(p.status)data=data.filter(r=>String(r.Status)===String(p.status));
  data.reverse();
  const page=Math.max(1,Number(p.page)||1), limit=Math.min(100,Math.max(1,Number(p.limit)||APP.PAGE_SIZE));
  return {items:data.slice((page-1)*limit,page*limit),total:data.length,page,limit};
}
function saveRecord_(u,p,module){
  const m=MODULES_[module];if(!m)throw new Error('Modul tidak dikenal.');
  const id=clean_(p.id,100), isUpdate=!!id;
  requirePermission_(u,m.perm+(isUpdate?'.update':'.create'));
  const data={};m.fields.forEach(k=>{if(p.record && p.record[k]!==undefined)data[k]=clean_(p.record[k],4000);});
  m.required.forEach(k=>{if(!data[k] && !isUpdate)throw new Error('Kolom wajib: '+k);});
  if(module==='santri' && data.NIS && rows_('Santri').some(x=>x.NIS===data.NIS && x.SantriID!==id))throw new Error('NIS sudah terdaftar.');
  if(module==='santri' && data.Status && ['AKTIF','NONAKTIF','CUTI','LULUS','KELUAR'].indexOf(String(data.Status).toUpperCase())<0)throw new Error('Status santri tidak valid. Pilih AKTIF, NONAKTIF, CUTI, LULUS, atau KELUAR.');
  if(module==='santri' && data.JenisKelamin && ['LAKI-LAKI','PEREMPUAN'].indexOf(String(data.JenisKelamin).toUpperCase())<0)throw new Error('Jenis kelamin tidak valid. Pilih LAKI-LAKI atau PEREMPUAN.');
  if(module==='izin' && data.Status && ['AKTIF','NONAKTIF','CUTI','LULUS','KELUAR'].indexOf(String(data.Status).toUpperCase())<0)throw new Error('Status perizinan tidak valid. Pilih AKTIF, NONAKTIF, CUTI, LULUS, atau KELUAR.');
  if(isUpdate){
    const exists=getById_(m.table,m.key,id);if(!exists)throw new Error('Data tidak ditemukan.');
    data.UpdatedAt=iso_();updateById_(m.table,m.key,id,data);
    let invoice=null,invoiceError='';
    if(module==='izin'){try{invoice=generateIzinInvoice_(u,getById_(m.table,m.key,id),id);}catch(err){invoiceError=String(err.message||err);}}
    audit_(u,'UPDATE',m.table,id,'Memperbarui data '+module);
    return {id,updated:true,invoice:invoice,invoiceError:invoiceError};
  }
  const newId=id_(m.key.replace('ID',''));
  data[m.key]=newId;data.CreatedAt=iso_();if(headers_(m.table).indexOf('UpdatedAt')>=0)data.UpdatedAt=iso_();
  if(module==='izin' && !data.Status)data.Status='AKTIF';
  if(module==='pelanggaran' && !data.Status)data.Status='DITINDAKLANJUTI';
  if(module==='patroli' && !data.Status)data.Status='SELESAI';
  append_(m.table,data);
  let invoice=null, invoiceError='';
  if(module==='izin'){try{invoice=generateIzinInvoice_(u,data,newId);}catch(err){invoiceError=String(err.message||err);}}
  audit_(u,'CREATE',m.table,newId,'Menambahkan data '+module);
  return {id:newId,created:true,invoice:invoice,invoiceError:invoiceError};
}
function removeRecord_(u,p,module){
  const m=MODULES_[module];if(!m)throw new Error('Modul tidak dikenal.');
  requirePermission_(u,m.perm+'.delete');
  if(!p.id)throw new Error('ID data wajib.');
  if(!deleteById_(m.table,m.key,p.id))throw new Error('Data tidak ditemukan.');
  audit_(u,'DELETE',m.table,p.id,'Menghapus data '+module);
  return {deleted:true};
}
function dashboard_(u){
  requirePermission_(u,'dashboard.read');
  const santri=rows_('Santri'), izin=rows_('Perizinan'), pel=rows_('Pelanggaran'), patrol=rows_('JadwalPatroli');
  const today=Utilities.formatDate(now_(),APP_TZ_(),'yyyy-MM-dd');
  const patrolTodayCount=patrol.filter(x=>{
    if(typeof patrolRunsOn_==='function') return patrolRunsOn_(x,today);
    return String(x.Tanggal).slice(0,10)===today;
  }).length;
  const activeCount=santri.filter(x=>String(x.Status||'AKTIF').toUpperCase()==='AKTIF').length;
  const nowKey=iso_().slice(0,7), monthly=[];
  // Ambil seluruh rentang bulan yang memiliki data agar filter tahun dapat menampilkan riwayat lengkap.
  const dateKeys=izin.map(x=>String(x.TanggalMulai||'').slice(0,7)).concat(pel.map(x=>String(x.Tanggal||'').slice(0,7))).filter(x=>/^\d{4}-\d{2}$/.test(x));
  const firstKey=dateKeys.length?dateKeys.sort()[0]:nowKey;
  let cursor=new Date(Number(firstKey.slice(0,4)),Number(firstKey.slice(5,7))-1,1);
  const end=new Date(Number(nowKey.slice(0,4)),Number(nowKey.slice(5,7))-1,1);
  while(cursor<=end){
    const key=Utilities.formatDate(cursor,APP_TZ_(),'yyyy-MM');
    const izinCount=izin.filter(x=>String(x.TanggalMulai||'').slice(0,7)===key).length;
    const pelCount=pel.filter(x=>String(x.Tanggal||'').slice(0,7)===key).length;
    monthly.push({bulan:key,izin:izinCount,pelanggaran:pelCount,izinPersen:activeCount?Math.round(izinCount/activeCount*1000)/10:0,pelanggaranPersen:activeCount?Math.round(pelCount/activeCount*1000)/10:0});
    cursor.setMonth(cursor.getMonth()+1);
  }
  const izinNow=monthly[monthly.length-1], pelNow=monthly[monthly.length-1];
  return {
    totalSantri:activeCount,
    izinAktif:izin.filter(x=>x.Status==='AKTIF').length,
    pelanggaranBulanIni:pel.filter(x=>String(x.Tanggal).slice(0,7)===nowKey).length,
    patroliHariIni:patrolTodayCount,
    izinPersen:izinNow.izinPersen,pelanggaranPersen:pelNow.pelanggaranPersen,monthlyStats:monthly,
    recentIzin:izin.slice(-5).reverse(),recentPelanggaran:pel.slice(-5).reverse()
  };
}

function santriViolationCounts_(u){
  requirePermission_(u,'santri.read');
  const counts={};
  rows_('Pelanggaran').forEach(x=>{
    const id=String(x.SantriID||'').trim();
    const nis=String(x.NIS||'').trim();
    const name=String(x.NamaSantri||'').trim().toLowerCase();
    // Catat beberapa kunci agar tetap cocok bila data pelanggaran lama
    // menyimpan ID internal, NIS, atau hanya nama santri.
    const keys=[];
    if(id){keys.push('ID:'+id);keys.push('NIS:'+id);}
    if(nis)keys.push('NIS:'+nis);
    if(name)keys.push('NAMA:'+name);
    [...new Set(keys)].forEach(key=>counts[key]=(counts[key]||0)+1);
  });
  return counts;
}

function santriViolationList_(u,p){
  requirePermission_(u,'santri.read');
  const id=String(p.santriId||'').trim();
  const nis=String(p.nis||'').trim();
  const name=String(p.nama||'').trim().toLowerCase();
  return rows_('Pelanggaran').filter(x=>{
    const rowId=String(x.SantriID||'').trim();
    const rowNis=String(x.NIS||'').trim();
    const rowName=String(x.NamaSantri||'').trim().toLowerCase();
    return (id && rowId===id) || (nis && (rowNis===nis || rowId===nis)) || ((!rowId && !rowNis) && name && rowName===name);
  }).reverse();
}

function izinHistory_(u,p){
  requirePermission_(u,'izin.read');
  const santriId=String(p.santriId||'').trim();
  const nama=String(p.namaSantri||'').trim().toLowerCase();
  return rows_('Perizinan').filter(x=>{
    const rowId=String(x.SantriID||'').trim();
    const rowName=String(x.NamaSantri||'').trim().toLowerCase();
    return (santriId && rowId===santriId) || ((!rowId || !santriId) && nama && rowName===nama);
  }).sort((a,b)=>String(b.TanggalMulai||'').localeCompare(String(a.TanggalMulai||'')));
}

function izinCounts_(u){
  requirePermission_(u,'izin.read');
  const counts={};
  rows_('Perizinan').forEach(x=>{
    const id=String(x.SantriID||'').trim();
    const name=String(x.NamaSantri||'').trim().toLowerCase();
    if(id)counts['ID:'+id]=(counts['ID:'+id]||0)+1;
    if(name)counts['NAMA:'+name]=(counts['NAMA:'+name]||0)+1;
  });
  return counts;
}
