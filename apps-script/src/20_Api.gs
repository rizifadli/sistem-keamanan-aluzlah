function doPost(e){
  resetRequestCache_();
  try{
    const p=JSON.parse(e.postData.contents||'{}');
    const expected=props_().getProperty('PROXY_SECRET');
    if(!expected || !secureEqual_(p.proxySecret,expected))return json_(fail_('UNAUTHORIZED_PROXY','Proxy tidak terautentikasi.'));
    const action=String(p.action||'');
    if(action==='health')return json_(ok_({name:APP.NAME,version:APP.VERSION,time:iso_()}));
    if(action==='login')return json_(ok_(login_(p)));
    const user=requireUser_(p.token);
    let result;
    switch(action){
      case 'logout': result=logout_(user,p.token);break;
      case 'me': result=publicUser_(user);break;
      case 'changePassword': result=changePassword_(user,p);break;
      case 'dashboard.summary': result=dashboard_(user);break;
      case 'records.list': result=listRecords_(user,p,p.module);break;
      case 'santri.violationCounts': result=santriViolationCounts_(user);break;
      case 'santri.violationList': result=santriViolationList_(user,p);break;
      case 'izin.history': result=izinHistory_(user,p);break;
      case 'izin.counts': result=izinCounts_(user);break;
      case 'records.save': result=saveRecord_(user,p,p.module);break;
      case 'izin.invoice': result=generateIzinInvoiceById_(user,p);break;
      case 'records.delete': result=removeRecord_(user,p,p.module);break;
      case 'pemberitahuan.list': result=announcementsList_(user);break;
      case 'pemberitahuan.save': result=announcementSave_(user,p);break;
      case 'pemberitahuan.delete': result=announcementDelete_(user,p);break;
      case 'patrol.list': result=patrolList_(user,p);break;
      case 'patrol.today': result=patrolToday_(user);break;
      case 'patrol.dashboard': result=patrolDashboard_(user,p);break;
      case 'patrol.users': result=patrolUsers_(user);break;
      case 'patrol.create': result=patrolCreate_(user,p);break;
      case 'patrol.update': result=patrolUpdate_(user,p);break;
      case 'patrol.attend': result=patrolAttend_(user,p);break;
      case 'patrol.photo': result=patrolPhoto_(user,p);break;
      case 'documents.generate': result=generateDocument_(user,p);break;
      case 'evaluasi.list': result=evaluationList_(user);break;
      case 'evaluasi.create': result=evaluationCreate_(user,p);break;
      case 'users.create': result=createUser_(user,p);break;
      case 'users.list':
        requirePermission_(user,'users.read');
        result=rows_('Users').map(x=>({userId:x.UserID,username:x.Username,nama:x.Nama,role:x.Role,status:x.Status,lastLogin:x.LastLogin}));break;
      case 'audit.list':
        requirePermission_(user,'audit.read');result=rows_('AuditLog').slice(-200).reverse();break;
      default: throw new Error('Aksi tidak dikenal.');
    }
    return json_(ok_(result));
  }catch(err){
    const msg=String(err && err.message || err);
    return json_(fail_(msg.indexOf('Akses ditolak')===0?'FORBIDDEN':'REQUEST_FAILED',msg));
  }
}
function doGet(){return json_(ok_({name:APP.NAME,version:APP.VERSION,status:'Backend aktif. Gunakan endpoint POST melalui proxy.'}));}
