var REQUEST_SS_ = null;
var REQUEST_SHEETS_ = Object.create(null);
var REQUEST_ROWS_ = Object.create(null);
var CACHE_VER_PREFIX_ = 'KEAM_TBL_VER_';
var CACHEABLE_TABLES_ = {
  Users: true,
  Sessions: true,
  Santri: true,
  Perizinan: true,
  Pelanggaran: true,
  Patroli: true,
  Dokumen: true,
  Pemberitahuan: true,
  JadwalPatroli: true,
  Evaluasi: true,
  KehadiranPatroli: true
};

function resetRequestCache_(){
  REQUEST_SS_ = null;
  REQUEST_SHEETS_ = Object.create(null);
  REQUEST_ROWS_ = Object.create(null);
}
function ss_(){
  if(REQUEST_SS_) return REQUEST_SS_;
  const id=props_().getProperty('SPREADSHEET_ID');
  if(!id) throw new Error('SPREADSHEET_ID belum disetel.');
  REQUEST_SS_ = SpreadsheetApp.openById(id);
  return REQUEST_SS_;
}
function sheet_(name){
  if(Object.prototype.hasOwnProperty.call(REQUEST_SHEETS_, name)) return REQUEST_SHEETS_[name];
  const sh=ss_().getSheetByName(name);
  if(!sh) throw new Error('Sheet '+name+' belum tersedia. Jalankan setupDatabase().');
  REQUEST_SHEETS_[name] = sh;
  return sh;
}
function cacheVersion_(name){
  try{
    return CacheService.getScriptCache().get(CACHE_VER_PREFIX_ + name) || '1';
  }catch(e){ return '1'; }
}
function bumpCacheVersion_(name){
  try{
    CacheService.getScriptCache().put(CACHE_VER_PREFIX_ + name, String(Date.now()), 21600);
  }catch(e){}
}
function invalidateRows_(name){
  delete REQUEST_ROWS_[name];
  if(CACHEABLE_TABLES_[name]) bumpCacheVersion_(name);
}
function headers_(name){ return APP.TABLES[name]; }
function rows_(name){
  if(Object.prototype.hasOwnProperty.call(REQUEST_ROWS_, name)) return REQUEST_ROWS_[name];
  let cacheKey = '';
  if(CACHEABLE_TABLES_[name]){
    try{
      cacheKey = 'KEAM_ROWS_V1_' + name + '_' + cacheVersion_(name);
      const cached = CacheService.getScriptCache().get(cacheKey);
      if(cached){
        const parsed = JSON.parse(cached);
        REQUEST_ROWS_[name] = parsed;
        return parsed;
      }
    }catch(e){}
  }
  const sh=sheet_(name);
  const lastRow=sh.getLastRow(), lastCol=sh.getLastColumn();
  if(lastRow<2 || lastCol<1) return REQUEST_ROWS_[name] = [];
  const vals=sh.getRange(1,1,lastRow,lastCol).getValues();
  const hs=vals[0].map(String);
  const result=vals.slice(1).filter(r=>r.some(v=>v!=='' && v!==null)).map(r=>{
    const o={};
    for(let i=0;i<hs.length;i++){
      const cell=r[i];
      o[hs[i]]=cell instanceof Date?iso_(cell):cell;
    }
    return o;
  });
  REQUEST_ROWS_[name] = result;
  if(CACHEABLE_TABLES_[name] && cacheKey){
    try{
      const serialized = JSON.stringify(result);
      if(serialized.length < 95000) CacheService.getScriptCache().put(cacheKey, serialized, 90);
    }catch(e){}
  }
  return result;
}
function append_(name,obj){
  const hs=headers_(name); const row=hs.map(h=>obj[h]===undefined?'':obj[h]);
  sheet_(name).appendRow(row);
  invalidateRows_(name);
  return obj;
}
function updateById_(name,key,id,patch){
  const sh=sheet_(name);
  const lastRow=sh.getLastRow(), lastCol=sh.getLastColumn();
  if(lastRow<2 || lastCol<1) return false;
  const hs=sh.getRange(1,1,1,lastCol).getValues()[0].map(String);
  const ix=hs.indexOf(key);
  if(ix<0) throw new Error('Kolom kunci tidak ditemukan.');
  const idColVals=sh.getRange(2,ix+1,lastRow-1,1).getValues();
  const targetId=String(id);
  for(let r=0;r<idColVals.length;r++){
    if(String(idColVals[r][0])===targetId){
      const rowNum=r+2;
      const rowVals=sh.getRange(rowNum,1,1,lastCol).getValues()[0];
      let changed=false;
      for(let c=0;c<hs.length;c++){
        if(Object.prototype.hasOwnProperty.call(patch,hs[c])){
          rowVals[c]=patch[hs[c]];
          changed=true;
        }
      }
      if(changed){
        sh.getRange(rowNum,1,1,lastCol).setValues([rowVals]);
        invalidateRows_(name);
      }
      return true;
    }
  }
  return false;
}
function deleteById_(name,key,id){
  const sh=sheet_(name);
  const lastRow=sh.getLastRow(), lastCol=sh.getLastColumn();
  if(lastRow<2 || lastCol<1) return false;
  const hs=sh.getRange(1,1,1,lastCol).getValues()[0].map(String);
  const ix=hs.indexOf(key);
  if(ix<0) return false;
  const idColVals=sh.getRange(2,ix+1,lastRow-1,1).getValues();
  const targetId=String(id);
  for(let r=0;r<idColVals.length;r++){
    if(String(idColVals[r][0])===targetId){
      sh.deleteRow(r+2);
      invalidateRows_(name);
      return true;
    }
  }
  return false;
}
function getById_(name,key,id){ return rows_(name).find(x=>String(x[key])===String(id)) || null; }
