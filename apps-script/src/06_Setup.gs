function setupDatabase(){
  const ss=ss_();
  Object.keys(APP.TABLES).forEach(name=>{
    let sh=ss.getSheetByName(name);
    if(!sh)sh=ss.insertSheet(name);
    const expected=APP.TABLES[name];
    if(sh.getLastRow()===0){sh.getRange(1,1,1,expected.length).setValues([expected]);sh.setFrozenRows(1);}
    else {
      const current=sh.getRange(1,1,1,Math.max(sh.getLastColumn(),1)).getValues()[0].map(String).filter(Boolean);
      if(expected.some((h,i)=>current[i]!==h))throw new Error('Header sheet '+name+' tidak cocok. Tidak ada data yang dihapus; periksa migrasi manual.');
    }
  });
  if(rows_('MigrationHistory').every(x=>String(x.Version)!=='1'))append_('MigrationHistory',{Version:1,AppliedAt:iso_(),AppliedBy:'SYSTEM'});
  if(!props_().getProperty('PASSWORD_PEPPER'))props_().setProperty('PASSWORD_PEPPER',Utilities.getUuid()+Utilities.getUuid());
  return 'Database siap. Pastikan buat admin awal.';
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
