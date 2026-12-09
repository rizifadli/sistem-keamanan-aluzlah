# Kontrak API
Semua request POST JSON ke `/api/proxy`.
- `health`
- `login` `{username,password}`
- `me` `{token}`
- `logout` `{token}`
- `changePassword` `{token,oldPassword,newPassword}`
- `dashboard.summary` `{token}`
- `records.list` `{token,module,page,limit,q,status}`
- `records.save` `{token,module,id,record}`
- `records.delete` `{token,module,id}`
- `users.create` `{token,username,nama,password,role}`
- `users.list` `{token}`
- `audit.list` `{token}`
Response: `{ok:true,data:...}` atau `{ok:false,error,message}`.
