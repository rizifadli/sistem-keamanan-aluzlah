# Kontrak API v5
Semua request POST JSON ke `/api/proxy`.
- `health`
- `login` `{username,password}`
- `me` `{token}`
- `logout` `{token}`
- `dashboard.summary` `{token}`
- `records.list` `{token,module,page,limit,q,status}`
- `records.save` `{token,module,id,record}`
- `records.delete` `{token,module,id}`
- `patrol.list` `{token,year,month,day}`
- `patrol.users` `{token}`
- `patrol.create` `{token,tanggal,jamMulai,jamSelesai,area,petugasId,catatan}`
- `patrol.attend` `{token,jadwalId,fotoBase64,catatan}`
- `documents.generate` `{token,id?,judul,kategori,isi}`
- `users.create` `{token,username,nama,password,role}`
- `users.list` `{token}`
- `audit.list` `{token}`

Response: `{ok:true,data:...}` atau `{ok:false,error,message}`.
