function props_(){ return PropertiesService.getScriptProperties(); }
function APP_TZ_(){ return props_().getProperty('APP_TIMEZONE') || 'Asia/Jakarta'; }
function now_(){ return new Date(); }
function iso_(d){ return Utilities.formatDate(d || now_(), APP_TZ_(), "yyyy-MM-dd'T'HH:mm:ss"); }
function id_(prefix){ return prefix + '-' + Utilities.getUuid().replace(/-/g,'').slice(0,16).toUpperCase(); }
function json_(obj){ return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
function ok_(data){ return {ok:true,data:data}; }
function fail_(code,message){ return {ok:false,error:code,message:message || code}; }
function clean_(v,max){ return String(v == null ? '' : v).trim().slice(0,max || 2000); }
function hash_(value){ return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, value, Utilities.Charset.UTF_8).map(b=>('0'+(b&255).toString(16)).slice(-2)).join(''); }
function secureEqual_(a,b){ a=String(a||''); b=String(b||''); if(a.length!==b.length)return false; let x=0; for(let i=0;i<a.length;i++)x|=a.charCodeAt(i)^b.charCodeAt(i); return x===0; }
function passwordHash_(password,salt,rounds){
  const pepper=props_().getProperty('PASSWORD_PEPPER');
  if(!pepper) throw new Error('PASSWORD_PEPPER belum disetel di Script Properties.');
  const iter=rounds||3000;
  let out=salt+'|'+password+'|'+pepper;
  for(let i=0;i<iter;i++) out=Utilities.base64Encode(Utilities.computeHmacSha256Signature(out,pepper));
  return hash_(out);
}
function verifyPasswordHash_(password,salt,storedHash){
  const fast=passwordHash_(password,salt,3000);
  if(secureEqual_(fast,storedHash)) return {ok:true,upgraded:false};
  const legacy=passwordHash_(password,salt,12000);
  if(secureEqual_(legacy,storedHash)) return {ok:true,upgraded:true};
  return {ok:false,upgraded:false};
}
function withLock_(fn){
  const lock=LockService.getScriptLock();
  if(!lock.tryLock(20000)) throw new Error('Sistem sedang sibuk. Coba kembali.');
  try{return fn();}finally{lock.releaseLock();}
}
function requireFields_(p,fields){
  fields.forEach(k=>{if(p[k]===undefined || p[k]===null || String(p[k]).trim()==='') throw new Error('Kolom wajib belum diisi: '+k);});
}
