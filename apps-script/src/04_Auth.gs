function login_(p){
  requireFields_(p,['username','password']);
  const username=clean_(p.username,80).toLowerCase();
  const user=rows_('Users').find(x=>String(x.Username).toLowerCase()===username && x.Status==='AKTIF');
  if(!user)throw new Error('Username atau password salah.');
  const check=passwordHash_(String(p.password),String(user.PasswordSalt));
  if(!secureEqual_(check,user.PasswordHash))throw new Error('Username atau password salah.');
  const token=Utilities.getUuid()+Utilities.getUuid();
  const expires=new Date(Date.now()+APP.SESSION_HOURS*3600000);
  append_('Sessions',{SessionID:id_('SES'),UserID:user.UserID,TokenHash:hash_(token),ExpiresAt:iso_(expires),CreatedAt:iso_(),Revoked:'FALSE'});
  updateById_('Users','UserID',user.UserID,{LastLogin:iso_()});
  audit_(user,'LOGIN','Auth',user.UserID,'Login berhasil');
  let dash=null;
  try{
    if(hasPermission_(user,'dashboard.read')) dash=dashboard_(user);
  }catch(e){}
  return {token,user:publicUser_(user),expiresAt:iso_(expires),dashboard:dash};
}
function requireUser_(token){
  if(!token)throw new Error('Sesi tidak ditemukan. Silakan login.');
  const th=hash_(String(token));
  const s=rows_('Sessions').find(x=>secureEqual_(x.TokenHash,th) && x.Revoked!=='TRUE' && new Date(x.ExpiresAt).getTime()>Date.now());
  if(!s)throw new Error('Sesi tidak valid atau kedaluwarsa. Silakan login kembali.');
  const u=getById_('Users','UserID',s.UserID);
  if(!u || u.Status!=='AKTIF')throw new Error('Akun tidak aktif.');
  return u;
}
function logout_(u,token){
  const th=hash_(String(token));
  const s=rows_('Sessions').find(x=>secureEqual_(x.TokenHash,th));
  if(s)updateById_('Sessions','SessionID',s.SessionID,{Revoked:'TRUE'});
  audit_(u,'LOGOUT','Auth',u.UserID,'Logout');
  return {loggedOut:true};
}
function changePassword_(u,p){
  requireFields_(p,['oldPassword','newPassword']);
  if(String(p.newPassword).length<12)throw new Error('Password baru minimal 12 karakter.');
  const current=getById_('Users','UserID',u.UserID);
  if(!secureEqual_(passwordHash_(p.oldPassword,current.PasswordSalt),current.PasswordHash))throw new Error('Password lama salah.');
  const salt=Utilities.getUuid();
  updateById_('Users','UserID',u.UserID,{PasswordSalt:salt,PasswordHash:passwordHash_(p.newPassword,salt),UpdatedAt:iso_()});
  return {changed:true};
}
function createUser_(actor,p){
  requirePermission_(actor,'users.create');
  requireFields_(p,['username','nama','password','role']);
  if(APP.ROLES.indexOf(p.role)<0)throw new Error('Role tidak valid.');
  if(String(p.password).length<12)throw new Error('Password minimal 12 karakter.');
  const username=clean_(p.username,80).toLowerCase();
  if(rows_('Users').some(x=>String(x.Username).toLowerCase()===username))throw new Error('Username sudah digunakan.');
  const salt=Utilities.getUuid(), uid=id_('USR');
  append_('Users',{UserID:uid,Username:username,Nama:clean_(p.nama,120),PasswordHash:passwordHash_(p.password,salt),PasswordSalt:salt,Role:p.role,Status:'AKTIF',CreatedAt:iso_(),UpdatedAt:iso_()});
  audit_(actor,'CREATE','Users',uid,'Membuat akun '+username);
  return {userId:uid};
}
