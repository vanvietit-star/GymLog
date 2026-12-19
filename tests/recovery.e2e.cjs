'use strict';
// Real browser recovery integrity: separate temporary profile, only synthetic fixtures.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const engine=({chromium,webkit})[process.argv[2]];
if(!engine)throw Error('Usage: node tests/recovery.e2e.cjs chromium|webkit [source directory]');
const root=path.resolve(process.argv[3]||path.join(__dirname,'..'));
async function main(){
 const source=await fs.readFile(path.join(root,'storage.js'),'utf8');
 const server=http.createServer((req,res)=>{
  res.writeHead(200,{'Content-Type':req.url==='/storage.js'?'text/javascript':'text/html','Cache-Control':'no-store'});
  res.end(req.url==='/storage.js'?source:'<!doctype html><title>Recovery probe</title><script src="/storage.js"></script>');
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port,profile=await fs.mkdtemp(path.join(os.tmpdir(),'gymlog-recovery-'));
 let context;
 try{
  context=await engine.launchPersistentContext(profile,{headless:true,acceptDownloads:true,...(process.env.GYMLOG_BROWSER_PATH?{executablePath:process.env.GYMLOG_BROWSER_PATH}:{})});
  const p=context.pages()[0]||await context.newPage();await p.goto(url);
  const seed=async (count,tag=0)=>p.evaluate(async ({count,tag})=>{
   const state=Storage.fresh(),photos=[];
   for(let i=0;i<count;i++){
    const id='photo-'+i,bytes=new Uint8Array(i===0?68:65537);
    for(let n=0;n<bytes.length;n++)bytes[n]=(n*17+i)%251;
    photos.push({id,blob:new Blob([bytes],{type:'image/png'})});
   }
   state.shooting=[{id:'sample',date:'2026-12-19',n:10,pts:70,photoIds:photos.map(x=>x.id)}];
   state.weights=[{id:'sample-weight',date:'2026-12-19',kg:60+tag}];
   await Storage.write(state,photos);return JSON.stringify(state)
  },{count,tag});
  const verifyZip=async(state)=>{
   const [download]=await Promise.all([p.waitForEvent('download',{timeout:5000}),p.evaluate(()=>Storage.exportRecovery())]);
   const bytes=Array.from(await fs.readFile(await download.path()));
   const parsed=await p.evaluate(async bytes=>{
    const q=await Storage.readImport(new File([new Uint8Array(bytes)],'recovery.zip'));
    const photos=await Promise.all(q.photos.map(async x=>({id:x.id,type:x.blob.type,bytes:Array.from(new Uint8Array(await x.blob.arrayBuffer()))})));
    return {state:JSON.stringify(q.state),photos}
   },bytes);
   assert.equal(parsed.state,state);
   assert.equal(parsed.photos.length,2);
   for(const [i,x] of parsed.photos.entries()){
    assert.equal(x.id,'photo-'+i);assert.equal(x.type,'image/png');
    assert.equal(x.bytes.length,i===0?68:65537);
    assert.ok(x.bytes.every((v,n)=>v===(n*17+i)%251),'recovery must preserve exact photo bytes')
   }
  };
  // Exercise old source repeatedly, including reopening after source photo records are gone.
  for(let i=0;i<8;i++){
   const state=await seed(2);
   await p.evaluate(async()=>Storage.replaceOrMerge(await Storage.getState(),{state:Storage.fresh(),photos:[]},'replace'));
   assert.equal(await p.evaluate(async()=> (await Storage.allPhotos()).length),0);
   if(i%2===1)await p.reload();
   try{await verifyZip(state)}
   catch(e){
    const evidence=await p.evaluate(async()=>{
     const db=await Storage.open(),req=db.transaction('kv').objectStore('kv').get('before-replace'),old=await new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});
     return Promise.all((old?.photos||[]).map(async p=>{try{return {id:p.id,size:p.blob.size,bytes:(await p.blob.arrayBuffer()).byteLength}}catch(e){return {id:p.id,size:p.blob?.size,error:e.name+': '+e.message}}}))
    });
    console.log('RECOVERY_BYTES_FAILURE',i,JSON.stringify(evidence));throw e
   }
  }
  console.log('PASS 8 recovery byte-for-byte rounds, including reloads');
  const previousState=await seed(2,1);
  await p.evaluate(async()=>{
   const state=Storage.fresh();state.shooting=[{id:'new',date:'2026-12-19',n:10,pts:70,photoIds:['photo-0']}];
   await Storage.replaceOrMerge(await Storage.getState(),{state,photos:[{id:'photo-0',blob:new Blob([Uint8Array.of(99)],{type:'image/png'})}]},'replace')
  });
  assert.equal(await p.evaluate(async()=>new Uint8Array(await (await Storage.getPhotos(['photo-0']))[0].blob.arrayBuffer())[0]),99);
  await verifyZip(previousState);
  console.log('PASS recovery preserves old bytes when an identical photo ID is overwritten');
  // Simulate an unreadable backing file in the actual browser. A Replace must abort
  // before deleting the live record if its recovery photo cannot be materialized.
  const state=await seed(2,2);
  const result=await p.evaluate(async()=>{
   const before=JSON.stringify(await Storage.getState()),original=Blob.prototype.arrayBuffer;
   let rejected=false;Blob.prototype.arrayBuffer=async function(){if(this.type==='image/png'&&this.size===65537)throw new DOMException('Synthetic unreadable backing file','NotFoundError');return original.call(this)};
   try{await Storage.replaceOrMerge(await Storage.getState(),{state:Storage.fresh(),photos:[]},'replace')}
   catch(e){rejected=true}
   finally{Blob.prototype.arrayBuffer=original}
   const after=JSON.stringify(await Storage.getState()),pics=await Storage.allPhotos();
   return {rejected,same:before===after,photos:pics.length}
  });
  assert.deepEqual(result,{rejected:true,same:true,photos:2},'unreadable recovery photo must prevent Replace from committing');
  assert.equal(await p.evaluate(async()=>JSON.stringify(await Storage.getState())),state);
  assert.deepEqual(await p.evaluate(async()=>Promise.all((await Storage.allPhotos()).map(async p=>({id:p.id,valid:Array.from(new Uint8Array(await p.blob.arrayBuffer())).every((v,n)=>v===(n*17+Number(p.id.split('-')[1]))%251)})))),[{id:'photo-0',valid:true},{id:'photo-1',valid:true}]);
  await verifyZip(previousState);
  console.log('PASS Replace refuses unreadable recovery photo with no partial writes, preserves prior recovery snapshot');
 }finally{
  await context?.close();await new Promise(resolve=>server.close(resolve));await fs.rm(profile,{recursive:true,force:true})
 }
}
main().catch(e=>{console.error(e);process.exitCode=1});
