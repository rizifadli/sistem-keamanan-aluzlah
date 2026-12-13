function login_(p){
  requireFields_(p,['username','password']);
  const username=clean_(p.username,80).toLowerCase();
  const user=rows_('Users').find(x=>String(x.Username).toLowerCase()===username && x.Status==='AKTIF');
  if(!user)throw new Error('Username atau password salah.');
  const check=verifyPasswordHash_(String(p.password),String(user.PasswordSalt),String(user.PasswordHash));
  if(!check.ok)throw new Error('Username atau password salah.');
  const token=Utilities.getUuid()+Utilities.getUuid();
  const th=hash_(token);
  const expires=new Date(Date.now()+APP.SESSION_HOURS*3600000);
  append_('Sessions',{SessionID:id_('SES'),UserID:user.UserID,TokenHash:th,ExpiresAt:iso_(expires),CreatedAt:iso_(),Revoked:'FALSE'});
  const userPatch={LastLogin:iso_()};
  if(check.upgraded){
    const newSalt=Utilities.getUuid();
    userPatch.PasswordSalt=newSalt;
    userPatch.PasswordHash=passwordHash_(String(p.password),newSalt,3000);
  }
  updateById_('Users','UserID',user.UserID,userPatch);
  try{
    CacheService.getScriptCache().put('KEAM_SES_'+th, JSON.stringify({userId:user.UserID,exp:expires.getTime()}), 1800);
  }catch(e){}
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
  let userId='';
  try{
    const cached=CacheService.getScriptCache().get('KEAM_SES_'+th);
    if(cached){
      const parsed=JSON.parse(cached);
      if(parsed && parsed.userId && parsed.exp>Date.now()) userId=parsed.userId;
    }
  }catch(e){}
  if(!userId){
    const s=rows_('Sessions').find(x=>secureEqual_(x.TokenHash,th) && x.Revoked!=='TRUE' && new Date(x.ExpiresAt).getTime()>Date.now());
    if(!s)throw new Error('Sesi tidak valid atau kedaluwarsa. Silakan login kembali.');
    userId=s.UserID;
    try{
      CacheService.getScriptCache().put('KEAM_SES_'+th, JSON.stringify({userId:userId,exp:new Date(s.ExpiresAt).getTime()}), 1800);
    }catch(e){}
  }
  const u=getById_('Users','UserID',userId);
  if(!u || u.Status!=='AKTIF')throw new Error('Akun tidak aktif.');
  return u;
}
function logout_(u,token){
  const th=hash_(String(token));
  try{CacheService.getScriptCache().remove('KEAM_SES_'+th);}catch(e){}
  const s=rows_('Sessions').find(x=>secureEqual_(x.TokenHash,th));
  if(s)updateById_('Sessions','SessionID',s.SessionID,{Revoked:'TRUE'});
  audit_(u,'LOGOUT','Auth',u.UserID,'Logout');
  return {loggedOut:true};
}
function changePassword_(u,p){
  if(String(u.Role||'').toUpperCase()!=='SUPER_ADMIN'){
    throw new Error('Akses ditolak: hanya Super Admin yang dapat mengganti password.');
  }
  requireFields_(p,['oldPassword','newPassword']);
  if(p.confirmPassword!==undefined && String(p.newPassword)!==String(p.confirmPassword)){
    throw new Error('Konfirmasi password baru tidak cocok.');
  }
  if(String(p.newPassword).length<12)throw new Error('Password baru minimal 12 karakter.');
  const adminCurrent=getById_('Users','UserID',u.UserID);
  const oldCheck=verifyPasswordHash_(String(p.oldPassword),String(adminCurrent.PasswordSalt),String(adminCurrent.PasswordHash));
  if(!oldCheck.ok)throw new Error('Password lama tidak sesuai.');
  const targetUserId=clean_(p.targetUserId||u.UserID,80);
  const targetUser=getById_('Users','UserID',targetUserId);
  if(!targetUser)throw new Error('Akun pengguna target tidak ditemukan.');
  const salt=Utilities.getUuid();
  updateById_('Users','UserID',targetUser.UserID,{
    PasswordSalt:salt,
    PasswordHash:passwordHash_(String(p.newPassword),salt,3000),
    UpdatedAt:iso_()
  });
  audit_(u,'UPDATE','Users',targetUser.UserID,'Mengganti password akun '+targetUser.Username+' ('+targetUser.Role+')');
  return {changed:true,targetUserId:targetUser.UserID,username:targetUser.Username,role:targetUser.Role};
}
function createUser_(actor,p){
  requirePermission_(actor,'users.create');
  requireFields_(p,['username','nama','password','role']);
  if(APP.ROLES.indexOf(p.role)<0)throw new Error('Role tidak valid.');
  if(String(p.password).length<12)throw new Error('Password minimal 12 karakter.');
  const username=clean_(p.username,80).toLowerCase();
  if(rows_('Users').some(x=>String(x.Username).toLowerCase()===username))throw new Error('Username sudah digunakan.');
  const salt=Utilities.getUuid(), uid=id_('USR');
  append_('Users',{UserID:uid,Username:username,Nama:clean_(p.nama,120),PasswordHash:passwordHash_(p.password,salt,3000),PasswordSalt:salt,Role:p.role,Status:'AKTIF',CreatedAt:iso_(),UpdatedAt:iso_()});
  audit_(actor,'CREATE','Users',uid,'Membuat akun '+username);
  return {userId:uid};
}
