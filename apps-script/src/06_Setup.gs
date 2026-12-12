function setupDatabase(){
  resetRequestCache_();
  const ss=ss_();
  Object.keys(APP.TABLES).forEach(name=>{
    let sh=ss.getSheetByName(name);
    if(!sh)sh=ss.insertSheet(name);
    const expected=APP.TABLES[name];
    if(sh.getLastRow()===0){sh.getRange(1,1,1,expected.length).setValues([expected]);sh.setFrozenRows(1);}
    else {
      const current=sh.getRange(1,1,1,Math.max(sh.getLastColumn(),1)).getValues()[0].map(String);
      expected.forEach((h,i)=>{
        if(current[i]===h)return;
        if(i>=sh.getLastColumn() && current.indexOf(h)<0){
          sh.getRange(1,sh.getLastColumn()+1).setValue(h);
          current.push(h);
          return;
        }
        throw new Error('Header sheet '+name+' tidak cocok pada kolom '+(i+1)+' ('+h+'). Tidak ada data yang dihapus; periksa migrasi manual.');
      });
    }
  });
  resetRequestCache_();
  if(rows_('MigrationHistory').every(x=>String(x.Version)!=='1'))append_('MigrationHistory',{Version:1,AppliedAt:iso_(),AppliedBy:'SYSTEM'});
  if(!props_().getProperty('PASSWORD_PEPPER'))props_().setProperty('PASSWORD_PEPPER',Utilities.getUuid()+Utilities.getUuid());
  migrateOperationsSchema_();
  resetRequestCache_();
  return 'Database siap. Skema operasional dan surat digital siap.';
}
function migrateOperationsSchema_(){
  const sh=sheet_('Santri'), hs=sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(String);
  if(hs.indexOf('Alamat')<0){sh.getRange(1,sh.getLastColumn()+1).setValue('Alamat');}
  const patrolSheet=sheet_('JadwalPatroli');
  const patrolHeaders=patrolSheet.getRange(1,1,1,patrolSheet.getLastColumn()).getValues()[0].map(String);
  ['NamaJadwal','HariAktif','BatasTerlambatMenit'].forEach(col=>{
    if(patrolHeaders.indexOf(col)<0){
      patrolSheet.getRange(1,patrolSheet.getLastColumn()+1).setValue(col);
      patrolHeaders.push(col);
    }
  });
  invalidateRows_('JadwalPatroli');
  const srows=rows_('Santri');
  srows.forEach(r=>{if(!r.Alamat && r.Catatan)updateById_('Santri','SantriID',r.SantriID,{Alamat:r.Catatan});});
  return true;
}
function migrateOperationsDatabase(){
  return migrateOperationsSchema_() ? 'Migrasi selesai. Kolom baru ditambahkan jika belum ada; data Catatan lama disalin.' : 'Migrasi gagal.';
}
function createInitialAdmin(){
  const username=props_().getProperty('INITIAL_ADMIN_USERNAME');
  const password=props_().getProperty('INITIAL_ADMIN_PASSWORD');
  if(!username || !password || password.length<12)throw new Error('Isi INITIAL_ADMIN_USERNAME dan INITIAL_ADMIN_PASSWORD (minimal 12 karakter) di Script Properties.');
  if(rows_('Users').length)throw new Error('User sudah ada. Fungsi ini hanya untuk database tanpa user.');
  const salt=Utilities.getUuid();
  append_('Users',{UserID:id_('USR'),Username:username.toLowerCase(),Nama:'Super Administrator',PasswordHash:passwordHash_(password,salt),PasswordSalt:salt,Role:'SUPER_ADMIN',Status:'AKTIF',CreatedAt:iso_(),UpdatedAt:iso_()});
  props_().deleteProperty('INITIAL_ADMIN_USERNAME'); props_().deleteProperty('INITIAL_ADMIN_PASSWORD');
  return 'Admin awal berhasil dibuat. Simpan kredensial dengan aman.';
}
