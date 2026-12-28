/* Offline storage, v9 migration and self-contained uncompressed ZIP backups. */
const Storage=(()=>{
  const DB='gym-log-v10',VER=1;
  let db=null,opening=null,saveQueue=Promise.resolve(),persistRequested=false;
  const uid=()=>typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():'id-'+Date.now()+'-'+Math.random().toString(36).slice(2);
  const fresh=()=>({version:10,workouts:[],shooting:[],weights:[],draft:null,timerUntil:0,settings:{},lastBackup:0,legacyRaw:null});
  function req(r){return new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
  function txDone(tx){return new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||new Error('Giao dịch bị hủy'))})}
  async function open(){if(db)return db;if(opening)return opening;opening=new Promise((resolve,reject)=>{const r=indexedDB.open(DB,VER);r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains('kv'))d.createObjectStore('kv');if(!d.objectStoreNames.contains('photos'))d.createObjectStore('photos',{keyPath:'id'})};r.onsuccess=()=>{const d=r.result;db=d;d.onclose=()=>{if(db===d)db=null};d.onversionchange=()=>{d.close();if(db===d)db=null};resolve(d)};r.onerror=()=>reject(r.error)});try{return await opening}finally{opening=null}}
  async function transaction(stores,mode){const d=await open();try{return d.transaction(stores,mode)}catch(e){if(e.name!=='InvalidStateError')throw e;if(db===d){db=null;try{d.close()}catch(_){}}return (await open()).transaction(stores,mode)}}
  async function getState(){const v=await req((await transaction('kv','readonly')).objectStore('kv').get('main'));if(v)return v;let data=fresh();let raw=null;try{raw=localStorage.getItem('ft')}catch(_){}if(raw){try{data=migrate(JSON.parse(raw));data.legacyRaw=raw}catch(e){data.migrationError=String(e.message||e);data.legacyRaw=raw}}await write(data);return data}
  function validDate(x){return typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)}
  function migrate(old){if(!old||!Array.isArray(old.logs)||!Array.isArray(old.bw))throw Error('Backup v9 không hợp lệ');const s=fresh();
    s.workouts=old.logs.map((l,i)=>{const template=W[l.type];const ex=template&&Array.isArray(template.ex)?template.ex:[];return{id:'v9-w-'+String(l.id??i)+'-'+i,date:validDate(l.date)?l.date:'1970-01-01',startedAt:Number(l.id)||0,planId:'legacy-'+String(l.type||''),planName:template?.n||'Buổi cũ '+String(l.type||''),duration:Math.max(0,Number(l.min)||0),legacyShowerMinutes:15,exercises:(Array.isArray(l.sets)?l.sets:[]).map((sets,j)=>({id:'legacy-'+String(l.type||'')+'-'+j,name:ex[j]?.[0]||'Bài tập cũ #'+(j+1),reps:ex[j]?.[2]||'',sets:(Array.isArray(sets)?sets:[]).map(v=>({w:Math.max(0,Number(v.w)||0),r:Math.max(0,Number(v.r)||0),d:true}))})),legacyType:l.type,legacyOriginal:l}});
    s.shooting=(Array.isArray(old.sh)?old.sh:[]).map((x,i)=>({id:'v9-sh-'+String(x.id??i)+'-'+i,date:validDate(x.date)?x.date:'1970-01-01',n:Number(x.n)||0,pts:Number(x.pts)||0,out:x.out===undefined?null:Number(x.out),dist:Number(x.dist)||null,gun:String(x.gun||''),ammo:String(x.ammo||''),note:String(x.note||''),targetId:'unknown',mode:'quick',series:[],photoIds:[],legacyOriginal:x}));
    s.weights=old.bw.map((x,i)=>({id:'v9-bw-'+i,date:x.date,kg:Number(x.kg)}));
    if(old.draft&&W[old.draft.type]&&Array.isArray(old.draft.sets)){const t=W[old.draft.type];s.draft={id:uid(),planId:'legacy-'+old.draft.type,planName:t.n,startedAt:Number(old.draft.t0)||Date.now(),exercises:t.ex.map((e,i)=>({id:'legacy-'+old.draft.type+'-'+i,name:e[0],reps:e[2],sets:(old.draft.sets[i]||[]).map(x=>({w:x.w??'',r:x.r??'',d:!!x.d}))}))}};
    s.lastBackup=Number(old.lastBackup)||0;return s}
  async function write(state,added=[],removed=[],recovery=null,finishCheckpoint=undefined){
    const snapshot=JSON.parse(JSON.stringify(state)),adds=added.map(p=>({...p})),removes=[...removed],backup=recovery?JSON.parse(JSON.stringify(recovery)):null,checkpoint=finishCheckpoint==null?finishCheckpoint:JSON.parse(JSON.stringify(finishCheckpoint));
    saveQueue=saveQueue.catch(()=>{}).then(async()=>{
      const tx=await transaction(['kv','photos'],'readwrite'),done=txDone(tx),kv=tx.objectStore('kv'),photos=tx.objectStore('photos');
      const apply=()=>{kv.put(snapshot,'main');if(checkpoint===null)kv.delete('last-finished-workout');else if(checkpoint!==undefined)kv.put(checkpoint,'last-finished-workout');for(const x of adds)photos.put(x);for(const id of removes)photos.delete(id)};
      const abort=()=>{try{tx.abort()}catch(_){}};
      let recoveryError=null;
      try{if(backup){
        const old=kv.get('main'),pics=photos.getAll();
        pics.onsuccess=()=>{
          // Detach recovery photos from the original IndexedDB Blob backing files.
          // Keep the *same* readwrite transaction active while copying bytes, so
          // a failed copy aborts before any live record is overwritten/deleted.
          let copies=null,copyFailed=false;
          const materialize=async()=>{const result=[];for(const p of pics.result){
            if(!p?.blob)throw Error('Thiếu dữ liệu ảnh dự phòng');
            result.push({...p,blob:new Blob([await p.blob.arrayBuffer()],{type:p.blob.type})});
          }return result};
          materialize().then(result=>{copies=result},error=>{copyFailed=true;recoveryError=error});
          const advance=()=>{try{
            if(copyFailed){abort();return}
            if(copies===null){kv.getKey('main').onsuccess=advance;return}
            kv.put({state:old.result||backup,photos:copies,createdAt:Date.now()},'before-replace');apply();
          }catch(error){recoveryError=error;abort()}};
          advance();
        };
      }else apply()}catch(e){abort();await done.catch(()=>{});throw e}
      try{await done}catch(error){if(recoveryError)throw Error('Không tạo được bản dự phòng trước Replace: '+(recoveryError.message||recoveryError));throw error}
      if(!persistRequested){persistRequested=true;try{Promise.resolve(navigator.storage?.persist?.()).catch(()=>{})}catch(_){}}
    });return saveQueue
  }
  // Device-local, short-lived checkpoint. Same kv store and transaction as the workout;
  // deliberately excluded from JSON/ZIP exports and legacy state/schema.
  async function getFinishCheckpoint(){
    const c=await req((await transaction('kv','readonly')).objectStore('kv').get('last-finished-workout'));
    if(!c||typeof c.signature!=='string'||!Number.isFinite(c.createdAt)||!Number.isFinite(c.timerUntil)||!c.draft)return null;
    try{validateState({...fresh(),draft:c.draft});return c}catch(_){return null}
  }
  async function getPhotos(ids){const tx=await transaction('photos','readonly');const st=tx.objectStore('photos');return Promise.all((ids||[]).map(id=>req(st.get(id))))}
  async function allPhotos(){return req((await transaction('photos','readonly')).objectStore('photos').getAll())}
  function validateState(s){
    const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
    const bad=(path)=>{throw Error('Backup không hợp lệ tại '+path)};
    const date=x=>validDate(x)&&Number.isFinite(Date.parse(x+'T00:00:00Z'))&&new Date(x+'T00:00:00Z').toISOString().slice(0,10)===x;
    const id=x=>typeof x==='string'&&x.length>0&&x.length<=512;
    const num=x=>typeof x==='number'&&Number.isFinite(x)||typeof x==='string'&&/^\d+(?:[.,]\d+)?$/.test(x)&&Number.isFinite(Number(x.replace(',','.')));
    const nonneg=x=>num(x)&&Number(String(x).replace(',','.'))>=0;
    const list=(a,p,max)=>{if(!Array.isArray(a)||a.length>max)bad(p)};
    const unique=(a,p)=>{const seen=new Set();a.forEach((v,i)=>{if(!object(v)||!id(v.id)||seen.has(v.id))bad(p+'['+i+'].id');seen.add(v.id)})};
    const exs=(a,p,draft=false)=>{list(a,p,128);a.forEach((e,i)=>{const k=p+'['+i+']';if(!object(e)||!id(e.id)||typeof e.name!=='string')bad(k);list(e.sets,k+'.sets',256);e.sets.forEach((z,j)=>{if(!object(z)||typeof z.d!=='boolean')bad(k+'.sets['+j+']');for(const key of ['w','r']){const v=z[key];if(draft&&!z.d){if(v!=null&&typeof v!=='number'&&typeof v!=='string')bad(k+'.sets['+j+'].'+key);}else if(!nonneg(v)&&!(key==='w'&&(v==null||v==='')&&['giây','lần'].includes(e.unit)))bad(k+'.sets['+j+'].'+key)}});if(e.unit!=null&&typeof e.unit!=='string')bad(k+'.unit')})};
    if(!object(s)||s.version!==10)bad('version');
    for(const k of ['workouts','shooting','weights']){list(s[k],k,30000);unique(s[k],k);s[k].forEach((v,i)=>{if(!date(v.date))bad(k+'['+i+'].date')})}
    s.workouts.forEach((w,i)=>{const p='workouts['+i+']';exs(w.exercises,p+'.exercises');if(w.duration!=null&&!nonneg(w.duration))bad(p+'.duration')});
    s.shooting.forEach((w,i)=>{const p='shooting['+i+']';if(!nonneg(w.n)||!nonneg(w.pts))bad(p);if(w.photoIds!=null){list(w.photoIds,p+'.photoIds',1500);if(w.photoIds.some(x=>!id(x)))bad(p+'.photoIds')}if(w.series!=null){list(w.series,p+'.series',500);if(w.series.some(v=>!object(v)||!nonneg(v.shots)||!nonneg(v.pts)))bad(p+'.series')}});
    s.weights.forEach((w,i)=>{if(!nonneg(w.kg))bad('weights['+i+'].kg')});
    if(s.draft!=null){if(!object(s.draft)||!id(s.draft.id)||!nonneg(s.draft.startedAt))bad('draft');exs(s.draft.exercises,'draft.exercises',true);if(!s.draft.exercises.length)bad('draft.exercises')}
    if(s.settings!=null&&!object(s.settings))bad('settings');
    if(s.settings?.training!=null&&!object(s.settings.training))bad('settings.training');
    if(s.settings?.weightSteps!=null&&!object(s.settings.weightSteps))bad('settings.weightSteps');
    return {...fresh(),...s,draft:s.draft??null,settings:s.settings??{}};
  }
  function dataForExport(s){const copy=JSON.parse(JSON.stringify(s));delete copy.migrationError;return copy}
  function downloadBlob(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}
  const encoder=new TextEncoder(),decoder=new TextDecoder();
  const crcTable=(()=>{const t=new Uint32Array(256);for(let i=0;i<256;i++){let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;t[i]=c>>>0}return t})();
  function crc(bytes){let c=0xffffffff;for(const b of bytes)c=crcTable[(c^b)&255]^(c>>>8);return(c^0xffffffff)>>>0}
  function zipStore(entries){const chunks=[],central=[];let offset=0;const now=new Date(),tm=(now.getHours()<<11)|(now.getMinutes()<<5)|(Math.floor(now.getSeconds()/2)),dt=((now.getFullYear()-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate();
    const p16=(dv,off,n)=>dv.setUint16(off,n,true),p32=(dv,off,n)=>dv.setUint32(off,n,true);
    for(const {name,data} of entries){const fn=encoder.encode(name),buf=data instanceof Uint8Array?data:new Uint8Array(data),sz=buf.length,cc=crc(buf);if(fn.length>65535||sz>0xffffffff)throw Error('File ZIP quá lớn');const lh=new Uint8Array(30+fn.length),v=new DataView(lh.buffer);p32(v,0,0x04034b50);p16(v,4,20);p16(v,6,0x0800);p16(v,8,0);p16(v,10,tm);p16(v,12,dt);p32(v,14,cc);p32(v,18,sz);p32(v,22,sz);p16(v,26,fn.length);lh.set(fn,30);chunks.push(lh,buf);const ch=new Uint8Array(46+fn.length),cv=new DataView(ch.buffer);p32(cv,0,0x02014b50);p16(cv,4,20);p16(cv,6,20);p16(cv,8,0x0800);p16(cv,10,0);p16(cv,12,tm);p16(cv,14,dt);p32(cv,16,cc);p32(cv,20,sz);p32(cv,24,sz);p16(cv,28,fn.length);p32(cv,42,offset);ch.set(fn,46);central.push(ch);offset+=lh.length+sz}
    const dirStart=offset;for(const c of central){chunks.push(c);offset+=c.length}const end=new Uint8Array(22),e=new DataView(end.buffer);p32(e,0,0x06054b50);p16(e,8,central.length);p16(e,10,central.length);p32(e,12,offset-dirStart);p32(e,16,dirStart);chunks.push(end);return new Blob(chunks,{type:'application/zip'})}
  async function exportFile(state,type='zip'){const iso=new Date().toISOString().slice(0,10);let blob,name;if(type==='json'){const jsonState=dataForExport(state);for(const shot of jsonState.shooting)shot.photoIds=[];jsonState.photosExcluded=true;blob=new Blob([JSON.stringify(jsonState,null,2)],{type:'application/json'});name='gym-log-v10-'+iso+'.json'}else{const pics=await allPhotos(),entries=[{name:'state.json',data:encoder.encode(JSON.stringify(dataForExport(state)))}];for(const p of pics){if(p&&p.blob)entries.push({name:'photos/'+p.id+'.'+(p.blob.type==='image/png'?'png':p.blob.type==='image/webp'?'webp':'jpg'),data:new Uint8Array(await p.blob.arrayBuffer())})}blob=zipStore(entries);name='gym-log-v10-full-'+iso+'.zip'}downloadBlob(blob,name);return{photos:type==='zip'?(await allPhotos()).length:0,size:blob.size}}
  async function exportRecovery(){const old=await req((await transaction('kv','readonly')).objectStore('kv').get('before-replace'));if(!old)throw Error('Chưa có bản dự phòng Replace');const entries=[{name:'state.json',data:encoder.encode(JSON.stringify(dataForExport(old.state)))}];for(const p of old.photos||[]){if(p?.blob)entries.push({name:'photos/'+p.id+'.'+(p.blob.type==='image/png'?'png':p.blob.type==='image/webp'?'webp':'jpg'),data:new Uint8Array(await p.blob.arrayBuffer())})}const blob=zipStore(entries);downloadBlob(blob,'gym-log-v10-before-replace.zip');return true}
  function unzipOwn(raw){const bytes=new Uint8Array(raw),dv=new DataView(raw),max=bytes.length;let eocd=-1;for(let i=max-22;i>=Math.max(0,max-65557);i--)if(dv.getUint32(i,true)===0x06054b50){eocd=i;break}if(eocd<0)throw Error('Không tìm thấy cấu trúc ZIP');const cnt=dv.getUint16(eocd+10,true),base=dv.getUint32(eocd+16,true),map=new Map();if(cnt>1500)throw Error('ZIP có quá nhiều file');let off=base,total=0;
    for(let i=0;i<cnt;i++){if(off+46>max||dv.getUint32(off,true)!==0x02014b50)throw Error('ZIP lỗi');const method=dv.getUint16(off+10,true),ck=dv.getUint32(off+16,true),sz=dv.getUint32(off+20,true),size=dv.getUint32(off+24,true),nl=dv.getUint16(off+28,true),extra=dv.getUint16(off+30,true),comment=dv.getUint16(off+32,true),loc=dv.getUint32(off+42,true),name=decoder.decode(bytes.slice(off+46,off+46+nl));if(method!==0||size!==sz)throw Error('ZIP không tương thích: chỉ nhận backup ZIP do Gym Log tạo');if(loc+30>max||dv.getUint32(loc,true)!==0x04034b50)throw Error('ZIP thiếu dữ liệu');const ln=dv.getUint16(loc+26,true),le=dv.getUint16(loc+28,true),start=loc+30+ln+le;if(start+sz>max)throw Error('ZIP bị cắt');total+=sz;if(total>300*1024*1024)throw Error('ZIP vượt 300 MB');const body=bytes.slice(start,start+sz);if(crc(body)!==ck)throw Error('ZIP sai checksum');if(name==='state.json'||/^photos\/[a-zA-Z0-9_-]+\.(webp|png|jpg)$/.test(name))map.set(name,body);off+=46+nl+extra+comment}return map}
  async function readImport(file){if(file.size>310*1024*1024)throw Error('File vượt 310 MB');if(/\.json$/i.test(file.name)){const parsed=JSON.parse(await file.text());const state=validateState(parsed.version===10?parsed:migrate(parsed));for(const shot of state.shooting)shot.photoIds=[];return{state,photos:[]}}const files=unzipOwn(await file.arrayBuffer());if(!files.has('state.json'))throw Error('ZIP thiếu state.json');const state=validateState(JSON.parse(decoder.decode(files.get('state.json')))),photos=[];for(const [path,data] of files){if(path==='state.json')continue;const m=path.match(/^photos\/([^/]+)\.(webp|png|jpg)$/),id=m?.[1];if(!id)continue;photos.push({id,blob:new Blob([data],{type:m[2]==='jpg'?'image/jpeg':'image/'+m[2]})})}const refs=new Set(state.shooting.flatMap(x=>x.photoIds||[]));for(const id of refs){if(!photos.some(p=>p.id===id))throw Error('ZIP thiếu ảnh: '+id)}return{state,photos}}
  async function replaceOrMerge(current,payload,mode){if(!['merge','replace'].includes(mode))throw Error('Chế độ nhập không hợp lệ');let next,added=payload.photos,removed=[];const validated=validateState(payload.state);if(mode==='replace'){next=validated;removed=(await allPhotos()).map(x=>x.id).filter(id=>!added.some(p=>p.id===id))}else{next=JSON.parse(JSON.stringify(validateState(current)));if(next.settings?.training==null&&payload.state.settings?.training!=null){next.settings=next.settings||{};next.settings.training=JSON.parse(JSON.stringify(payload.state.settings.training))}for(const field of ['workouts','shooting','weights']){const known=new Set(next[field].map(x=>String(x.id)));if(field==='workouts'&&next.draft)known.add(String(next.draft.id));for(const item of payload.state[field])if(!known.has(String(item.id))){next[field].push(item);known.add(String(item.id))}}const known=new Set((await allPhotos()).map(x=>x.id));added=added.filter(x=>!known.has(x.id))}await write(next,added,removed,mode==='replace'?current:null,null);return next}
  return {uid,fresh,open,getState,write,getFinishCheckpoint,getPhotos,allPhotos,migrate,validateState,readImport,replaceOrMerge,exportFile,exportRecovery,downloadBlob};
})();