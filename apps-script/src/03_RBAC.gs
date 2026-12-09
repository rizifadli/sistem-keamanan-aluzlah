function hasPermission_(role,permission){
  const list=PERMISSIONS[role]||[];
  if(list.indexOf('*')>=0)return true;
  return list.some(rule=>rule===permission || (rule.endsWith('.*') && permission.indexOf(rule.slice(0,-1))===0));
}
function requirePermission_(user,permission){
  if(!user || !hasPermission_(user.Role,permission)) throw new Error('Akses ditolak untuk aksi ini.');
}
function publicUser_(u){ return {userId:u.UserID,username:u.Username,nama:u.Nama,role:u.Role}; }
