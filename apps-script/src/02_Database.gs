function ss_(){
  const id=props_().getProperty('SPREADSHEET_ID');
  if(!id) throw new Error('SPREADSHEET_ID belum disetel.');
  return SpreadsheetApp.openById(id);
}
function sheet_(name){
  const sh=ss_().getSheetByName(name);
  if(!sh) throw new Error('Sheet '+name+' belum tersedia. Jalankan setupDatabase().');
  return sh;
}
function headers_(name){ return APP.TABLES[name]; }
function rows_(name){
  const sh=sheet_(name), vals=sh.getDataRange().getValues();
  if(vals.length<2)return [];
  const hs=vals[0].map(String);
  return vals.slice(1).filter(r=>r.some(v=>v!=='' && v!==null)).map(r=>{
    const o={}; hs.forEach((h,i)=>o[h]=r[i] instanceof Date?iso_(r[i]):r[i]); return o;
  });
}
function append_(name,obj){
  const hs=headers_(name); const row=hs.map(h=>obj[h]===undefined?'':obj[h]);
  sheet_(name).appendRow(row); return obj;
}
function updateById_(name,key,id,patch){
  const sh=sheet_(name), vals=sh.getDataRange().getValues(), hs=vals[0].map(String), ix=hs.indexOf(key);
  if(ix<0)throw new Error('Kolom kunci tidak ditemukan.');
  for(let r=1;r<vals.length;r++){
    if(String(vals[r][ix])===String(id)){
      Object.keys(patch).forEach(k=>{const c=hs.indexOf(k);if(c>=0)sh.getRange(r+1,c+1).setValue(patch[k]);});
      return true;
    }
  }
  return false;
}
function deleteById_(name,key,id){
  const sh=sheet_(name), vals=sh.getDataRange().getValues(), ix=vals[0].map(String).indexOf(key);
  for(let r=1;r<vals.length;r++)if(String(vals[r][ix])===String(id)){sh.deleteRow(r+1);return true;}
  return false;
}
function getById_(name,key,id){ return rows_(name).find(x=>String(x[key])===String(id)) || null; }
