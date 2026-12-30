'use strict';
// Browser regression only: no production origin, credentials or real user data.
const { chromium,webkit }=require('playwright');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const candidate=path.resolve(__dirname,'..'),baseline=path.resolve(process.argv[3]||''),engine=({chromium,webkit})[process.argv[2]];
if(!engine||!process.argv[3])throw Error('Usage: node tests/browser.e2e.cjs chromium|webkit <baseline>');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.md':'text/plain; charset=utf-8','.txt':'text/plain'};
const scenario=process.argv[4]||'upgrade';if(!['fresh','upgrade'].includes(scenario))throw Error('Unknown scenario');
const previous=process.env.GYMLOG_BASELINE_VERSION||'11.5.3',current='11.5.11';
let root=scenario==='upgrade'?baseline:candidate;const requests=[];
const server=http.createServer(async(req,res)=>{try{
 const u=new URL(req.url,'http://127.0.0.1');
 if(u.pathname==='/observer'){res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'});return res.end('<!doctype html><title>Observer</title>')}
 if(!u.pathname.startsWith('/GymLog/')){res.writeHead(404);return res.end()}
 const relative=decodeURIComponent(u.pathname.slice('/GymLog/'.length))||'index.html',file=path.resolve(root,relative);
 if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end()}
 const bytes=await fs.readFile(file);requests.push({version:root===baseline?previous:current,url:u.pathname+u.search,status:200});res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);
 }catch(e){requests.push({url:req.url,status:404,error:e.message});res.writeHead(404);res.end('Not found')}});
async function run(){
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port,url=origin+'/GymLog/';
 const profile=await fs.mkdtemp(path.join(os.tmpdir(),'gymlog-e2e-'));
 const context=await engine.launchPersistentContext(profile,{headless:true,viewport:{width:390,height:844},hasTouch:true,acceptDownloads:true,serviceWorkers:'allow',...(process.env.GYMLOG_BROWSER_PATH?{executablePath:process.env.GYMLOG_BROWSER_PATH}:{})});
 try{

 const errors=[];const track=p=>{p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());return p};
 const workerStatus=(p,slot)=>p.evaluate(async slot=>{
  const r=await navigator.serviceWorker.getRegistration(location.pathname.startsWith('/GymLog/')?location.href:new URL('/GymLog/',location.origin).href);
  const describe=()=>({scope:r?.scope,installing:r?.installing?.state,waiting:r?.waiting?.state,active:r?.active?.state,controller:navigator.serviceWorker.controller?.state,cacheNames:null});
  const deadline=Date.now()+15000;let worker=r?.[slot];while(!worker&&Date.now()<deadline){await new Promise(r=>setTimeout(r,100));worker=r?.[slot]}
  const states={...describe(),cacheNames:await caches.keys()};if(!worker)return {error:'Missing '+slot+' worker',states};
  return new Promise(resolve=>{const channel=new MessageChannel(),timer=setTimeout(()=>{channel.port1.close();resolve({error:'No cache status from '+slot,states})},10000);channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();resolve({...e.data,states})};worker.postMessage({type:'GYMLOG_CACHE_STATUS'},[channel.port2])})
 },slot);
 const cacheSnapshot=p=>p.evaluate(async()=>{const result={};for(const k of await caches.keys())result[k]=(await (await caches.open(k)).keys()).map(x=>x.url);return result});
 const ready=async(p)=>{
  try{await p.waitForFunction(()=>typeof S!=='undefined'&&S&&document.querySelector('[data-action=v11-gym]'),{},{timeout:45000})}catch(e){console.error('boot state',await p.evaluate(()=>({title:document.title,body:document.body.innerText.slice(0,400),errors:typeof ui!=='undefined'?ui.failure:null})));throw e}
  try{await p.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated',{},{timeout:45000})}catch(e){console.error('controller state',await p.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();return {installing:r?.installing?.state,waiting:r?.waiting?.state,active:r?.active?.state,controller:navigator.serviceWorker.controller?.state,cacheNames:await caches.keys()}}));throw e}
 };
 let page=track(context.pages()[0]||await context.newPage());await page.goto(url);await ready(page);assert.equal(await page.title(),'Gym Log VIETNE v'+(scenario==='upgrade'?previous:current));console.log('initial page caches',JSON.stringify(Object.fromEntries(Object.entries(await cacheSnapshot(page)).map(([k,v])=>[k,v.length]))));
 // Seed synthetic workout, draft, shooting photo and bodyweight through real storage.
 const seeded=await page.evaluate(async()=>{
  const state=Storage.fresh(),date=localDay(),ex=fromCatalog('biceps',2);ex.sets[0]={w:7.5,r:10,d:true,kind:'working'};
  state.workouts=[{id:'sample-w',date,planId:'A',planName:'Full Body A',duration:30,exercises:[{...ex,sets:[ex.sets[0]]}]}];
  state.weights=[{id:'sample-bw',date,kg:60}];
  state.shooting=[{id:'sample-s',date,n:10,pts:70,out:0,dist:25,gun:'sample',ammo:'sample',note:'sample',targetId:'unknown',mode:'quick',series:[],photoIds:['fixture-photo']}];
  const draft=fromCatalog('biceps',2);draft.sets[0]={w:'12,5',r:'10',d:false,kind:'working'};
  state.draft={id:'sample-draft',planId:'B',planName:'Full Body B',startedAt:Date.now(),exercises:[draft,fromCatalog('chest-machine',2),fromCatalog('plank',2),fromCatalog('incline-db',2),fromCatalog('lat-pulldown',2),fromCatalog('rdl',2)]};
  const png=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII='),c=>c.charCodeAt(0));
  await Storage.write(state,[{id:'fixture-photo',blob:new Blob([png],{type:'image/png'})}]);const clip=new File([new Uint8Array([0,1,2,3])],'fixture.mp4',{type:'video/mp4'});await PersonalVideos.save('biceps',clip,1);S=state;return JSON.stringify(state);
 });
 const observer=track(await context.newPage());await observer.goto(origin+'/observer');
 // Independent CacheStorage smoke test without GymLog's SW scope; fails on browser persistence regressions.
 await observer.evaluate(async()=>{const c=await caches.open('e2e-platform-probe');await c.put('/e2e-platform-probe',new Response('persistent'))});
 await observer.reload();
 assert.equal(await observer.evaluate(async()=>{const c=await caches.open('e2e-platform-probe'),r=await c.match('/e2e-platform-probe');return r?await r.text():null}),'persistent','browser CacheStorage persistence without app worker');
 await observer.evaluate(()=>caches.delete('e2e-platform-probe'));
 console.log('PASS independent browser cache persistence');
 if(scenario==='upgrade'){
  root=candidate;await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update()});
  const waiting=await workerStatus(page,'waiting');console.log('waiting worker',JSON.stringify(waiting));assert.equal(waiting.error,undefined);assert.equal(waiting.version,current);assert.equal(waiting.complete,true,'waiting worker precache incomplete');assert.ok(waiting.count===74);
  assert.equal(await page.title(),'Gym Log VIETNE v'+previous,'do not reload an active old client');
  await page.close();
  await observer.waitForFunction(async()=>{const r=await navigator.serviceWorker.getRegistration('/GymLog/');return r?.active?.state==='activated'&&!r.waiting},{},{timeout:45000});
  page=track(await context.newPage());await page.goto(url);await ready(page);assert.equal(await page.title(),'Gym Log VIETNE v'+current);
 }
 const active=await workerStatus(page,'active');console.log('active worker',JSON.stringify(active));assert.equal(active.error,undefined);assert.equal(active.version,current);assert.equal(active.complete,true,'activated worker cache incomplete');
 const visible=await cacheSnapshot(page);console.log('controlled page cache names/counts',JSON.stringify(Object.fromEntries(Object.entries(visible).map(([k,v])=>[k,v.length]))));assert.ok(visible[active.cacheName]?.length===74,'new page must have complete cache');assert.ok(!Object.keys(visible).some(x=>x.startsWith('gym-v11-dev-12:')||(scenario==='upgrade'&&x.startsWith('gym-v'+previous+':'))),'old scoped cache removed only after activation');
 assert.equal(await page.evaluate(async()=>JSON.stringify(await Storage.getState())),seeded,'upgrade preserved entire saved state');
 assert.equal(await page.evaluate(async()=>{const p=(await Storage.getPhotos(['fixture-photo']))[0];return p?.blob?btoa(String.fromCharCode(...new Uint8Array(await p.blob.arrayBuffer()))):null}),'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII=');
 assert.equal(await page.evaluate(async version=>{const c=await caches.open('gym-v'+version+':'+location.origin+'/GymLog/');return (await c.keys()).length===74},current),true);
 assert.equal(await page.evaluate(async()=>{const blob=await PersonalVideos.get('biceps');return blob?.size===4}),true);
 console.log('PASS upgrade/real IDB/photo and video blob preservation/scoped cache');
 // Verify malicious or malformed inputs are rejected before writes.
 assert.equal(await page.evaluate(async()=>{const before=JSON.stringify(await Storage.getState());const broken=Storage.fresh();broken.weights=[{id:'bad',date:'<b>marker</b>',kg:60}];let rejected=false;try{await Storage.readImport(new File([JSON.stringify(broken)],'bad.json'))}catch(_){rejected=true}return rejected&&humanDay('<b>marker</b>')==='—'&&JSON.stringify(await Storage.getState())===before}),true);
 assert.equal(await page.evaluate(async()=>{const p=await Storage.readImport(new File([JSON.stringify({logs:[],bw:[{date:localDay(),kg:60}]})],'legacy.json'));return p.state.version===10&&p.state.weights[0].kg===60}),true);
 console.log('PASS safe date and import rejection/valid v9 import');
 // ZIP export and Replace recovery (real transactions with Blob photos).
 await page.bringToFront();const [zip]=await Promise.all([page.waitForEvent('download'),page.evaluate(()=>Storage.exportFile(S,'zip'))]);const bytes=Array.from(await fs.readFile(await zip.path()));
 assert.equal(await page.evaluate(async data=>{const p=await Storage.readImport(new File([new Uint8Array(data)],'roundtrip.zip'));return p.state.workouts.length===1&&p.state.draft.id==='sample-draft'&&p.photos.length===1},bytes),true);
 await page.evaluate(async()=>{S=await Storage.replaceOrMerge(S,{state:Storage.fresh(),photos:[]},'replace')});
 assert.equal(await page.evaluate(async()=>{const s=await Storage.getState();return !s.workouts.length&&!(await Storage.allPhotos()).length}),true);
 const [backup]=await Promise.all([page.waitForEvent('download'),page.evaluate(()=>Storage.exportRecovery())]);const recovery=Array.from(await fs.readFile(await backup.path()));
 await page.evaluate(async data=>{const p=await Storage.readImport(new File([new Uint8Array(data)],'recovery.zip'));S=await Storage.replaceOrMerge(S,p,'replace');render()},recovery);
 assert.equal(await page.evaluate(async()=>JSON.stringify(await Storage.getState())),seeded,'recovered full state');
 assert.equal(await page.evaluate(async()=>{const p=(await Storage.getPhotos(['fixture-photo']))[0];return p?.blob?btoa(String.fromCharCode(...new Uint8Array(await p.blob.arrayBuffer()))):null}),'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII=');
 assert.equal(await page.evaluate(async()=>{const old=JSON.stringify(await Storage.getState());const next={...S,weights:[...S.weights,{id:'failed',date:localDay(),kg:61}]};let rejected=false;try{await Storage.write(next,[{blob:new Blob(['invalid key'])}])}catch(_){rejected=true}return rejected&&JSON.stringify(await Storage.getState())===old}),true,'real transaction failure must not partially commit');
 console.log('PASS ZIP roundtrip, Replace recovery including photos and failed transaction rollback');
 // Analytics uses isolated synthetic state, then restores the exact original seed.
 const analyticsErrors=[],onAnalyticsError=m=>{if(m.type()==='error')analyticsErrors.push(m.text())};
 page.on('console',onAnalyticsError);
 const emptyState=await page.evaluate(async()=>{S=Storage.fresh();await Storage.write(S);ui.tab='menu';ui.working=false;render();return JSON.stringify(await Storage.getState())});
 await page.locator('[data-action=v11-gym]').click();
 await page.locator('[data-to=progress]').click();
 await page.locator('.an-hero').waitFor();
 await page.locator('.an-tabs [data-an-tab=progress]').click();
 assert.match(await page.locator('#app').innerText(),/Chưa có bài tập trong kỳ/);
 assert.equal(await page.locator('#an-detail').count(),0);
 await page.locator('.an-tabs [data-an-tab=muscle]').click();
 assert.match(await page.locator('.an-muscle-panel').innerText(),/Chưa đủ dữ liệu A\/B\/C/);
 assert.equal(await page.locator('g[role=button][data-an-group=chest]').getAttribute('aria-label'),'Ngực: 0 set');
 await page.locator('.an-tabs [data-an-tab=overview]').click();
 assert.equal(await page.evaluate(async()=>JSON.stringify(await Storage.getState())),emptyState);
 const analyticsState=await page.evaluate(async()=>{
  const ex=(id,sets)=>({...fromCatalog(id,2),sets:sets.map(([w,r])=>({w,r,d:true,kind:'working'}))});
  const day=offset=>GymAnalytics.shift(localDay(),offset);
  S=Storage.fresh();S.settings.training={enabled:true,phase:1,level:12};
  S.workouts=[
   {id:'analytics-a',date:day(-17),planId:'A',planName:'Full Body A',duration:119.6,exercises:[ex('chest-machine',[[20,10],[20,10]]),ex('lateral-raise',[[7.5,15]])]},
   {id:'analytics-b',date:day(-10),planId:'B',planName:'Full Body B',duration:0,exercises:[ex('chest-machine',[[25,8],[20,8]]),ex('lateral-raise',[[8.75,15]])]}
  ];
  S.weights=[{id:'analytics-weight',date:day(-10),kg:'59,2'}];await Storage.write(S);render();return JSON.stringify(await Storage.getState());
 });
 await page.locator('[data-an-period="30"]').click();
 assert.match(await page.locator('.an-overview').innerText(),/2h 0m/);
 await page.locator('.an-stats-extra summary').click();
 assert.match(await page.locator('.an-stats-extra').innerText(),/Kỳ trước chưa đủ lịch sử/);
 assert.match(await page.locator('.an-overview').innerText(),/LƯỢT PR THEO BÀI/);
 await page.locator('.an-tabs [data-an-tab=progress]').click();
 await page.locator('[data-an-ex]').filter({hasText:'Lateral Raise'}).click();
 const lateral=JSON.stringify(['lateral-raise','kg mỗi tay']),chest=JSON.stringify(['chest-machine','kg']);
 assert.equal(await page.locator('#an-ex').inputValue(),lateral);
 assert.match(await page.locator('#an-detail .an-grid').innerText(),/8,75/);
 await page.locator('#an-ex').selectOption(chest);
 for(const metric of ['weight','reps','volume','est1rm']){
  const chip=page.locator('[data-an-metric="'+metric+'"]');await chip.click();assert.equal(await chip.getAttribute('aria-pressed'),'true');
 }
 await page.locator('#an-ex').selectOption(lateral);
 await page.locator('[data-an-period="7"]').click();assert.equal(await page.locator('#an-detail').count(),0);
 assert.match(await page.locator('#app').innerText(),/Chưa có bài tập trong kỳ/);
 for(const period of ['30','90','all']){
  const chip=page.locator('[data-an-period="'+period+'"]');await chip.click();
  assert.equal(await chip.getAttribute('aria-pressed'),'true');assert.equal(await page.locator('#an-ex').inputValue(),lateral);
  const geometry=await page.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,overflow:[...document.querySelectorAll('.an-ex-row,.an-grid,.an-panel,.an-period,#an-detail select')].some(el=>el.getBoundingClientRect().right>innerWidth+1||el.getBoundingClientRect().left<-1)}));
  assert.ok(geometry.scrollWidth<=geometry.width+1&&!geometry.overflow,'Analytics horizontal overflow: '+JSON.stringify(geometry));
 }
 await page.locator('[data-an-back]').click();assert.ok(await page.locator('#an-progress-list').isVisible());assert.equal(await page.locator('#an-detail').count(),0);
 await page.locator('.an-tabs [data-an-tab=muscle]').click();assert.ok(await page.locator('#an-muscle-map').isVisible());assert.equal(await page.locator('[data-an-period]').count(),0);
 assert.equal(await page.locator('g[role=button][data-an-group=shoulder]').getAttribute('aria-label'),'Vai: 0 set');
 await page.locator('g[role=button][data-an-group=shoulder]').click();assert.match(await page.locator('#an-muscle-detail').innerText(),/Chưa có working set/);
 assert.equal(await page.evaluate(async()=>JSON.stringify(await Storage.getState())),analyticsState,'Analytics must not change persisted state');
 assert.equal(await page.evaluate(()=>JSON.stringify(S)),analyticsState,'Analytics must not mutate in-memory state');
 // A complete recent A/B/C fixture verifies the infographic and exact exercise counts.
 const mapState=await page.evaluate(async()=>{const ex=(id,w,r)=>({...fromCatalog(id,2),sets:[{w,r,d:true,kind:'working'},{w,r,d:true,kind:'working'}]});const day=offset=>GymAnalytics.shift(localDay(),offset);
 S.workouts.push({id:'map-a',date:day(-5),planId:'A',duration:45,exercises:[ex('chest-machine',30,10),ex('lateral-raise',8.75,15)]},{id:'map-b',date:day(-3),planId:'B',duration:45,exercises:[ex('lat-pulldown',30,10),ex('biceps',6,10),ex('rear-delt',10,15)]},{id:'map-c',date:day(-1),planId:'C',duration:45,exercises:[ex('chest-machine',32.5,10),ex('triceps',12.5,10),ex('leg-press',50,10),ex('plank',0,40)]});S.weights.push({id:'map-weight',date:day(-1),kg:60});await Storage.write(S);render();return JSON.stringify(await Storage.getState())});
 const chestRegion=page.locator('g[role=button][data-an-group=chest]');assert.match(await chestRegion.getAttribute('aria-label'),/^Ngực: 4 \/ \d+ set$/);assert.match(await page.locator('.an-muscle-panel').innerText(),/Đủ vòng A\/B\/C/);
 await chestRegion.focus();await page.keyboard.press('Enter');assert.match(await page.locator('#an-muscle-detail').innerText(),/Chest Press/);assert.match(await page.locator('#an-muscle-detail').innerText(),/4 set/);
 const shot=async label=>{if(scenario!=='fresh')return;await page.evaluate(()=>scrollTo(0,0));if(process.env.GYMLOG_ANALYTICS_SHOTS){await fs.mkdir(process.env.GYMLOG_ANALYTICS_SHOTS,{recursive:true});await page.screenshot({path:path.join(process.env.GYMLOG_ANALYTICS_SHOTS,label+'.png'),fullPage:true})}if(process.argv[2]==='webkit'){const jpg=await page.screenshot({type:'jpeg',quality:42,scale:'css'}),data=jpg.toString('base64');for(let i=0;i<data.length;i+=6000)console.log('ANALYTICS_SCREEN '+label+' '+i+' '+data.slice(i,i+6000));}};
 await chestRegion.click();await shot('muscle');
 for(const width of [320,390,440]){
  await page.setViewportSize({width,height:956});
  for(const tab of ['overview','progress','muscle']){
   await page.locator('.an-tabs [data-an-tab='+tab+']').click();
   const geometry=await page.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,overflow:[...document.querySelectorAll('.an-screen button,.an-screen select,.an-panel,#an-muscle-map')].filter(e=>e.getClientRects().length).some(e=>e.getBoundingClientRect().right>innerWidth+1||e.getBoundingClientRect().left<-1)}));assert.ok(geometry.scrollWidth<=geometry.width+1&&!geometry.overflow,'Analytics overflow '+width+' '+tab+': '+JSON.stringify(geometry));
   if(tab==='muscle'){
    const failures=await page.evaluate(()=>{
     const svg=document.querySelector('#an-muscle-map'),issues=[];
     for(const label of svg.querySelectorAll('.an-map-label')){
      const id=label.dataset.anGroup,dot=label.querySelector('circle'),point=new DOMPoint(Number(dot.getAttribute('cx')),Number(dot.getAttribute('cy'))).matrixTransform(dot.getScreenCTM());
      const valid=[...svg.querySelectorAll('.an-region[data-an-group="'+id+'"] path')].some(path=>path.isPointInFill(point.matrixTransform(path.getScreenCTM().inverse())));
      if(!valid)issues.push(id+' marker outside muscle');
      for(const text of label.querySelectorAll('text')){const b=text.getBBox(),right=text.getAttribute('text-anchor')==='start';if(right?b.x<286||b.x+b.width>360:b.x<0||b.x+b.width>74)issues.push(id+' label outside column '+JSON.stringify({x:b.x,width:b.width}))}
     }return issues;
    });assert.deepEqual(failures,[],'Muscle leader geometry at '+width+'px');
   }
  }
 }
 await page.setViewportSize({width:390,height:844});await page.locator('.an-tabs [data-an-tab=overview]').click();await shot('overview');
 await page.locator('.an-tabs [data-an-tab=progress]').click();await shot('progress');await page.locator('[data-an-ex]').filter({hasText:'Chest Press'}).click();
 assert.equal(await page.evaluate(()=>getComputedStyle(document.body,'::after').display),'none','analytics header must not be obscured by the global decorative corner');
 const chartLayout=await page.evaluate(()=>({chart:document.querySelector('#an-detail .chart').getBoundingClientRect().top,picker:document.querySelector('#an-ex').getBoundingClientRect().top,footer:document.querySelector('#bottom-nav').getBoundingClientRect().top}));assert.ok(chartLayout.chart<chartLayout.picker&&chartLayout.chart<chartLayout.footer,'chart precedes the secondary exercise picker');
 await shot('detail');
 assert.equal(await page.evaluate(async()=>JSON.stringify(await Storage.getState())),mapState);assert.equal(await page.evaluate(()=>JSON.stringify(S)),mapState);
 // Weight page: true time spacing, independent raw/trend lines and readable OLED labels.
 const weightState=await page.evaluate(async()=>{const day=n=>GymAnalytics.shift(localDay(),n);S.weights=[{id:'early',date:day(-5),kg:58.5},{id:'middle',date:day(-3),kg:'59,2'},{id:'latest',date:day(0),kg:59.4}];await Storage.write(S);render();return JSON.stringify(await Storage.getState())});
 await page.locator('#bottom-nav [data-to=weight]').click();
 assert.match(await page.locator('.weight-number').innerText(),/59,4/);
 assert.match(await page.locator('.weight-legend-raw').innerText(),/59,4/);assert.match(await page.locator('.weight-legend-trend').innerText(),/59,03/);
 for(const width of [320,390,440]){
  await page.setViewportSize({width,height:956});
  const result=await page.evaluate(()=>{
   const series=name=>[...document.querySelectorAll('.weight-'+name+'-dot')].map(e=>({x:Number(e.getAttribute('cx')),y:Number(e.dataset.value)}));
   const contrast=(a,b)=>{const lum=s=>{const [r,g,b]=s.match(/[\d.]+/g).slice(0,3).map(Number).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b};const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
   const background=getComputedStyle(document.querySelector('.weight-hero')).backgroundColor;
   const ratios=[...document.querySelectorAll('.weight-hero .micro,.weight-number small,.weight-meta span,.weight-meta b')].map(e=>contrast(getComputedStyle(e).color,background));
   const raw=getComputedStyle(document.querySelector('.weight-raw-line')),trend=getComputedStyle(document.querySelector('.weight-trend-line'));
   const labels=[...document.querySelectorAll('.weight-axis')].map(e=>e.getBBox()).every(b=>b.x>=0&&b.x+b.width<=340&&b.y>=0&&b.y+b.height<=194);
   return {raw:series('raw'),trend:series('trend'),ratios,distinct:raw.stroke!==trend.stroke&&raw.strokeDasharray==='none'&&trend.strokeDasharray!=='none',labels,overflow:document.documentElement.scrollWidth>innerWidth+1,decor:getComputedStyle(document.body,'::after').display};
  });
  assert.deepEqual(result.raw.map(p=>p.y),[58.5,59.2,59.4]);assert.deepEqual(result.trend.map(p=>p.y),[58.5,58.85,59.03]);
  assert.deepEqual(result.raw.map(p=>p.x),result.trend.map(p=>p.x));const [a,b,c]=result.raw;assert.ok(Math.abs((b.x-a.x)/(c.x-b.x)-2/3)<.002);
  assert.ok(result.ratios.length>=4&&result.ratios.every(x=>x>=4.5)&&result.distinct&&result.labels&&!result.overflow&&result.decor==='none','Weight layout '+width+'px: '+JSON.stringify(result));
 }
 await page.setViewportSize({width:390,height:844});await shot('weight');
 assert.equal(await page.evaluate(async()=>JSON.stringify(await Storage.getState())),weightState);assert.equal(await page.evaluate(()=>JSON.stringify(S)),weightState);
 console.log('PASS Weight actual/trend distinct, true calendar-day spacing, contrast, SVG label bounds, 320/390/440px, read-only IDB/state');
 assert.deepEqual(analyticsErrors,[],'Analytics console errors');page.off('console',onAnalyticsError);
 await page.evaluate(async original=>{S=JSON.parse(original);await Storage.write(S);ui.tab='menu';ui.working=false;render()},seeded);
 assert.equal(await page.evaluate(async()=>JSON.stringify(await Storage.getState())),seeded,'original fixture restored');
 console.log('PASS Analytics three tabs, muscle map/keyboard/details, empty/seeded, period, metric, select, precision, 320/390/440px geometry, read-only IDB/state');
 // Real DOM timer stability and set persistence; only synthetic draft.
 await page.locator('[data-action=v11-gym]').click();
 await page.locator('[data-set=w][data-i="0"][data-j="0"]').waitFor();
 // Verify the exact catalog key, one moving scene, native black, and reduced motion.
 const scene=page.locator('.focus-ex:not([hidden]) .pixel-scene');
 await scene.waitFor();
 assert.equal(await scene.getAttribute('data-pixel'),'biceps');
 assert.equal(await scene.evaluate(el=>getComputedStyle(el).animationName),'carbon-pixel');
 assert.equal(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor),'rgb(0, 0, 0)');
 assert.equal(await scene.evaluate(async el=>{const url=getComputedStyle(el).backgroundImage.match(/url\(["']?([^"')]+)["']?\)/)?.[1];const img=new Image();img.src=url;await img.decode();return img.naturalWidth===192&&img.naturalHeight===64}),true);
 await page.emulateMedia({reducedMotion:'reduce'});assert.equal(await scene.evaluate(el=>getComputedStyle(el).animationName),'none');
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.locator('[data-ui=next]').click();assert.equal(await scene.getAttribute('data-pixel'),'chest-machine');
 await page.locator('[data-ui=next]').click();assert.equal(await scene.count(),0,'unsupported exercise retains original guide without wrong sprite');
 assert.ok(await page.locator('.focus-ex:not([hidden]) [data-action=show-guide]').isVisible());
 // Reproduce touch dismissal, repeated toggle, keyboard escape and selection.
 const sessionTrigger=page.locator('.carbon-session-menu .carbon-popover-toggle'),sessionPanel=page.locator('.carbon-session-tools');
 const beforeMenu=await page.evaluate(()=>JSON.stringify(S.draft));
 for(let i=0;i<3;i++){
  await sessionTrigger.tap();await sessionPanel.waitFor({state:'visible',timeout:2000});
  assert.equal(await sessionTrigger.getAttribute('aria-expanded'),'true');
  await sessionTrigger.tap();await sessionPanel.waitFor({state:'hidden',timeout:2000});
  assert.equal(await sessionTrigger.getAttribute('aria-expanded'),'false');
 }
 await sessionTrigger.tap();await sessionPanel.waitFor({state:'visible',timeout:2000});
 await page.locator('.carbon-plan').tap();await sessionPanel.waitFor({state:'hidden',timeout:2000});
 await sessionTrigger.tap();await sessionPanel.waitFor({state:'visible',timeout:2000});
 await page.keyboard.press('Escape');await sessionPanel.waitFor({state:'hidden',timeout:2000});
 assert.equal(await page.evaluate(()=>JSON.stringify(S.draft)),beforeMenu,'opening/dismissing menu must not mutate draft');
 await sessionTrigger.tap();await page.locator('[data-ui=all]').tap();
 await sessionPanel.waitFor({state:'hidden',timeout:2000});
 console.log('PASS touch popover closes on second tap, outside touch, Escape and selection without draft changes');
 assert.equal(await page.locator('.pixel-scene').first().evaluate(el=>getComputedStyle(el).animationName),'none');
 await page.locator('[data-ui=focus][data-index="0"]').click();
 // The focus transition itself must never move the card horizontally beyond the viewport.
 await page.setViewportSize({width:320,height:956});
 await page.locator('[data-ui=focus][data-index="1"]').click();
 await page.locator('[data-ui=focus][data-index="0"]').click();
 assert.equal(await page.locator('.focus-ex:not([hidden])').evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth}),true,'focus animation stays inside viewport');
 // Verify settled geometry with system motion disabled.
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.waitForFunction(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 for(const width of [320,390,440]){
  await page.setViewportSize({width,height:956});
  const rects=await page.evaluate(()=>({page:document.documentElement.scrollWidth,viewport:innerWidth,overflow:[...document.querySelectorAll('#app button,#app input,#app .carbon-workout-head,#app .ex-title,#app .pixel-scene,#bottom-nav button')].filter(el=>el.getClientRects().length).map(el=>({name:el.className||el.dataset.action||el.tagName,left:Math.round(el.getBoundingClientRect().left),right:Math.round(el.getBoundingClientRect().right)})).filter(r=>r.left< -1||r.right>innerWidth+1)}));
  assert.ok(rects.page<=rects.viewport&&rects.overflow.length===0,'horizontal overflow at '+width+': '+JSON.stringify(rects));
  assert.ok((await page.locator('.focus-ex:not([hidden]) [data-action=toggle-set]').first().boundingBox()).height>=44);
 }
 // Test 17 Pro Max portrait with simulated standalone safe-area insets.
 await page.setViewportSize({width:440,height:956});
 await page.addStyleTag({content:'body:has(#app[data-anime-workout=true]){--carbon-safe-top:68px;--carbon-safe-bottom:34px}'});
 await page.locator('[data-ui=focus][data-index="3"]').click();
 const geometry=()=>page.evaluate(()=>{
  const rect=s=>document.querySelector(s).getBoundingClientRect();
  const dock=document.querySelector('#rest-dock');
  const footer=Math.min(rect('#bottom-nav').top,dock.hidden?innerHeight:rect('#rest-dock').top);
  return {viewport:innerHeight,document:document.documentElement.scrollHeight,scrollY,top:rect('.carbon-workout-head').top,finish:rect('[data-action=finish-workout]').bottom,footer,rows:[...document.querySelectorAll('.focus-ex:not([hidden]) .set-table:not(.header)')].length};
 });
 const compact=async label=>{await page.evaluate(()=>scrollTo(0,0));await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));const g=await geometry();console.log('COMPACT '+label,JSON.stringify(g));assert.ok(g.top>=68&&g.finish<=g.footer+1&&g.document<=g.viewport+1&&g.scrollY===0,label+' fits without scroll or overlap: '+JSON.stringify(g));};
 await compact('2 sets long title');
 // Save preview evidence only in the synthetic fresh WebKit job.
 if(scenario==='fresh'&&process.argv[2]==='webkit'){
  const jpg=await page.screenshot({type:'jpeg',quality:82,scale:'css'});
  const data=jpg.toString('base64');for(let i=0;i<data.length;i+=6000)console.log('COMPACT_SCREEN normal '+i+' '+data.slice(i,i+6000));
 }
 const tools=page.locator('.focus-ex:not([hidden]) .carbon-tools');
 assert.equal(await tools.getAttribute('open'),null);
 await tools.locator('summary').click();
 assert.ok(await tools.locator('[data-action=add-set]').isVisible());
 assert.ok(await tools.locator('[data-action=add-warmup]').isVisible());
 assert.ok(await tools.locator('[data-action=swap-exercise]').isVisible());
 await tools.locator('[data-action=add-set]').click();
 await page.waitForFunction(()=>document.querySelectorAll('.focus-ex:not([hidden]) .set-table:not(.header)').length===3&&!ui.mutationBusy);
 assert.ok(await tools.evaluate(el=>el.open),'tools remain open after editing a set');
 await tools.locator('summary').click();
 await compact('3 sets long title');
 // Actual timer DOM (synthetic timer only; no persistent alteration).
 await page.evaluate(()=>{S.timerUntil=Date.now()+150000;drawTimer()});
 await compact('3 sets with rest dock');
 if(scenario==='fresh'&&process.argv[2]==='webkit'){
  const jpg=await page.screenshot({type:'jpeg',quality:82,scale:'css'});
  const data=jpg.toString('base64');for(let i=0;i<data.length;i+=6000)console.log('COMPACT_SCREEN rest '+i+' '+data.slice(i,i+6000));
 }
 // Reference-matched screen: use a temporary in-memory fixture, never write it to the database.
 const beforePreview=await page.evaluate(()=>JSON.stringify(S));
 await page.evaluate(()=>{
  const previous=fromCatalog('biceps',2);
  previous.sets=previous.sets.map(()=>({w:6,r:12,d:true,kind:'working'}));
  S.workouts=[{id:'reference-history',date:localDay(),planId:'A',planName:'Full Body A',duration:40,exercises:[previous]}];
  S.draft={id:'reference-preview',planId:'A',planName:'Full Body A',startedAt:Date.now()-2538000,trainingSnapshot:{enabled:true,phase:1,level:12},exercises:PLANS.A.ids.map(id=>{
   const ex=fromCatalog(id,2);ex.sets=ex.sets.map(()=>({w:id==='biceps'?6:20,r:12,d:id!=='biceps',kind:'working'}));return ex;
  })};
  S.timerUntil=Date.now()+75000;render();
 });
 await compact('2 sets Biceps with rest and 5 exercises completed');
 assert.equal(await page.locator('.exercise-selector .is-done').count(),5);
 assert.equal(await page.locator('.focus-ex:not([hidden]) .pixel-scene').getAttribute('data-pixel'),'biceps');
 assert.equal(await page.locator('.focus-ex:not([hidden]) .carbon-previous').innerText(),'Lần trước 6 kg × 12');
 assert.match(await page.locator('.focus-ex:not([hidden]) .carbon-ex-rir').innerText(),/RIR 3–4/);
 assert.equal(await page.locator('[data-ui=next]').isDisabled(),true);
 assert.equal(await page.locator('.carbon-rest-menu').count(),1);
 assert.equal(await page.locator('[data-action=timer-plus]').isVisible(),false);
 await page.locator('.carbon-rest-menu .carbon-popover-toggle').tap();
 assert.ok(await page.locator('[data-action=timer-plus]').isVisible());
 await page.locator('.carbon-plan').tap();
 await page.locator('.carbon-rest-actions').waitFor({state:'hidden',timeout:2000});
 await sessionTrigger.tap();await sessionPanel.waitFor({state:'visible',timeout:2000});
 await page.locator('.carbon-rest-menu .carbon-popover-toggle').tap();
 await sessionPanel.waitFor({state:'hidden',timeout:2000});
 assert.ok(await page.locator('[data-action=timer-plus]').isVisible());
 assert.ok(await page.locator('[data-action=timer-minus]').isVisible());
 await page.locator('.carbon-rest-menu .carbon-popover-toggle').click();
 if(scenario==='fresh'&&process.argv[2]==='webkit'){
  const jpg=await page.screenshot({type:'jpeg',quality:85,scale:'device'});
  const data=jpg.toString('base64');for(let i=0;i<data.length;i+=6000)console.log('COMPACT_SCREEN biceps '+i+' '+data.slice(i,i+6000));
 }
 await page.evaluate(saved=>{S=JSON.parse(saved);S.timerUntil=0;render()},beforePreview);
 await page.locator('[data-ui=focus][data-index="0"]').click();
 await page.setViewportSize({width:390,height:844});
 await page.emulateMedia({reducedMotion:'no-preference'});
 console.log('PASS correct sprite selection, fallback, reduced motion, overview pause, OLED and 320/390/440px geometry');

 await page.evaluate(async()=>{const b=document.querySelector('[data-action=toggle-set][data-i="0"][data-j="0"]');await Promise.all([act(b),act(b)])});
 assert.equal(await page.evaluate(async()=>{const s=await Storage.getState();return s.draft.exercises[0].sets[0].d===true&&s.timerUntil>0}),true);
 // Actual rest state: a logged set stops the repeated lifting loop immediately.
 const spriteState=()=>scene.evaluate(el=>({motion:getComputedStyle(el).animationName,status:getComputedStyle(el,'::after').content}));
 assert.deepEqual(await spriteState(),{motion:'carbon-pixel-rest',status:'"NGHỈ"'});
 assert.match(await scene.evaluate(el=>getComputedStyle(el).backgroundImage),/rest-water\.webp/);
 const restTiming=await scene.evaluate(el=>{const a=el.getAnimations().find(x=>x.animationName==='carbon-pixel-rest');const d=a.effect.getTiming().duration;return {duration:d,frames:a.effect.getKeyframes().map(f=>[Math.round(f.computedOffset*d),parseFloat(f.backgroundPosition??f.backgroundPositionX)])}});
 assert.deepEqual(restTiming,{duration:2950,frames:[[0,0],[640,50],[920,100],[2070,50],[2350,0],[2950,0]]});

 await page.emulateMedia({reducedMotion:'reduce'});assert.deepEqual(await spriteState(),{motion:'none',status:'"NGHỈ"'});
 await page.emulateMedia({reducedMotion:'no-preference'});

 assert.equal(await page.evaluate(()=>{drawTimer();const a=document.querySelector('[data-action=timer-plus]');drawTimer();return !!a&&a===document.querySelector('[data-action=timer-plus]')}),true);
 const oldDeadline=await page.evaluate(()=>S.timerUntil);
 await page.locator('.carbon-rest-menu .carbon-popover-toggle').click();
 await page.locator('[data-action=timer-plus]').click();
 await page.waitForFunction(old=>S.timerUntil===old+30000&&!ui.mutationBusy,oldDeadline);
 await page.locator('[data-action=timer-minus]').click();
 await page.waitForFunction(old=>S.timerUntil===old&&!ui.mutationBusy,oldDeadline);
 await page.locator('.carbon-rest-menu .carbon-popover-toggle').click();
 assert.equal(await page.locator('[data-action=timer-plus]').isVisible(),false);
 console.log('PASS rest menu adjusts timer using existing actions');
 assert.equal(await page.evaluate(()=>workoutSnapshot().exercises[0].sets[0].w),12.5);
 console.log('PASS double action/timer identity/decimal');
 // Finish the second working set using actual saved actions; not merely setting a CSS class.
 await page.locator('[data-set=w][data-i="0"][data-j="1"]').fill('12,5');
 await page.locator('[data-set=r][data-i="0"][data-j="1"]').fill('10');
 const completedMotion=await page.evaluate(async()=>{
  await act(document.querySelector('[data-action=toggle-set][data-i="0"][data-j="1"]'));
  const sprite=document.querySelector('.focus-ex:not([hidden]) .pixel-scene');
  const a=sprite.getAnimations().find(a=>a.effect?.target===sprite);
  return a?{duration:a.effect.getTiming().duration,frames:a.effect.getKeyframes().length}:null;
 });
 assert.deepEqual(completedMotion,{duration:1950,frames:6},'a newly completed exercise must play the supplied sequence once');
 assert.match(await scene.evaluate(el=>getComputedStyle(el).backgroundImage),/exercise-clear\.webp/);
 assert.deepEqual(await spriteState(),{motion:'none',status:'"✓ XONG BÀI"'});
 assert.equal(await page.evaluate(async()=>{const s=await Storage.getState();return s.draft.exercises[0].sets.every(z=>z.d)&&s.timerUntil>0}),true);
 await page.evaluate(()=>render());
 assert.deepEqual(await spriteState(),{motion:'none',status:'"✓ XONG BÀI"'});
 assert.equal(await scene.evaluate(el=>el.getAnimations().length),0,'re-render must not replay celebration');
 // Unchecking resumes the rest state; skipping rest returns to the normal exercise loop.
 await page.locator('[data-action=toggle-set][data-i="0"][data-j="1"]').click();
 await page.waitForFunction(()=>!ui.mutationBusy&&!S.draft.exercises[0].sets[1].d);
 assert.deepEqual(await spriteState(),{motion:'carbon-pixel-rest',status:'"NGHỈ"'});
 await page.locator('[data-action=timer-stop]').click();await page.waitForFunction(()=>!S.timerUntil&&!ui.mutationBusy);
 assert.equal((await spriteState()).motion,'carbon-pixel');
 // Natural expiry also returns to lifting without changing saved working-set ticks.
 await page.evaluate(()=>{S.timerUntil=Date.now()+10000;drawTimer()});
 assert.equal((await spriteState()).motion,'carbon-pixel-rest');
 await page.evaluate(()=>{S.timerUntil=Date.now()-10;drawTimer()});
 assert.equal((await spriteState()).motion,'carbon-pixel');
 await page.waitForFunction(()=>!S.timerUntil&&!ui.mutationBusy);
 assert.equal(await page.evaluate(async()=>{const s=await Storage.getState();return s.draft.exercises[0].sets[0].d&&!s.draft.exercises[0].sets[1].d}),true);
 console.log('PASS sprite rest/finish state, one-shot celebration, reduced motion, untick, timer skip/expiry and persisted working sets');

 // Offline cold start, using a fresh page but same origin/context data.
 // Stop the actual origin rather than using Playwright's offline flag (WebKit issue #42775).
 await new Promise(resolve=>{server.close(resolve);server.closeAllConnections()});
 assert.equal(await observer.evaluate(async()=>{try{await fetch('/unavailable-network-probe',{cache:'no-store'});return false}catch(_){return true}}),true,'uncached network request must fail');
 await page.close();page=track(await context.newPage());await page.goto(url);await ready(page);assert.equal(await page.title(),'Gym Log VIETNE v'+current);
 assert.equal(await page.evaluate(async()=>{const s=await Storage.getState();return s.workouts.length===1&&s.draft.exercises[0].sets[0].d}),true);
 const offlineSprites=await page.evaluate(async()=>Promise.all(['biceps','rest-water','exercise-clear','workout-clear'].map(async name=>{const img=new Image();img.src='./pixel/'+name+'.webp';await img.decode();return [name,img.naturalWidth,img.naturalHeight]})));
 assert.deepEqual(offlineSprites,[['biceps',192,64],['rest-water',192,64],['exercise-clear',192,64],['workout-clear',192,64]],'supplied sprites decode offline');
 await page.locator('[data-action=v11-gym]').click();await page.locator('[data-to=progress]').click();await page.locator('.an-tabs [data-an-tab=muscle]').click();assert.ok(await page.locator('#an-muscle-map').isVisible());assert.match(await page.locator('.an-muscle-panel').innerText(),/Chưa đủ dữ liệu A\/B\/C/);await page.locator('g[role=button][data-an-group=biceps]').click();assert.match(await page.locator('#an-muscle-detail').innerText(),/Biceps Curl/);
 console.log('PASS offline cold start and muscle map with origin stopped');
 // Actual saved workout (while origin is stopped) must play the third supplied animation.
 await page.locator('#bottom-nav [data-to=home]').click();
 const savedMotion=await page.evaluate(async()=>{
  const before=JSON.stringify(await Storage.getState());await act(document.querySelector('[data-action=finish-workout]'));
  if(JSON.stringify(await Storage.getState())!==before||document.getElementById('modal').hidden)throw Error('finish tap unexpectedly committed');
  await act(document.querySelector('[data-action=close-modal]'));
  if(JSON.stringify(await Storage.getState())!==before)throw Error('cancel confirmation changed state');
  await act(document.querySelector('[data-action=finish-workout]'));
  await act(document.querySelector('[data-action=confirm-finish-workout]'));
  const el=document.querySelector('.sakuga-workout-sprite'),a=el?.getAnimations()[0];
  return {url:el&&getComputedStyle(el).backgroundImage,duration:a?.effect.getTiming().duration,frames:a?.effect.getKeyframes().length};
 });
 assert.match(savedMotion.url,/workout-clear\.webp/);assert.equal(savedMotion.duration,2240);assert.equal(savedMotion.frames,4);
 assert.equal(await page.evaluate(async()=>{const s=await Storage.getState();return !s.draft&&s.workouts.length===2&&s.workouts.some(w=>w.id==='sample-draft')}),true,'workout celebration follows persisted save');
 await page.locator('.sakuga-workout-sprite').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished.catch(()=>{}))));
 assert.equal(await page.locator('.sakuga-workout-sprite').evaluate(el=>parseFloat(getComputedStyle(el).backgroundPosition)),100,'hold the final celebration pose');
 await shot('workout-clear');
 await page.locator('[data-sakuga-dismiss]').click();
 assert.equal(await page.locator('.sakuga-workout-sprite').count(),0);
 const checkpoint=await page.evaluate(async()=>Storage.getFinishCheckpoint());
 assert.equal(checkpoint.draft.id,'sample-draft');
 assert.equal(checkpoint.draft.exercises[0].sets.length,2);
 // Device-local checkpoint survives an offline cold start and atomically restores full draft.
 await page.close();page=track(await context.newPage());await page.goto(url);await ready(page);
 await page.locator('[data-action=v11-gym]').click();await page.locator('[data-to=history]').click();
 await page.locator('[data-action=resume-finished-workout]').click();
 await page.waitForFunction(()=>S.draft?.id==='sample-draft'&&!ui.mutationBusy);
 assert.deepEqual(await page.evaluate(async()=> (await Storage.getState()).draft),checkpoint.draft);
 assert.equal(await page.evaluate(async()=>{const s=await Storage.getState();return !s.workouts.some(w=>w.id==='sample-draft')&&s.workouts.length===1&&await Storage.getFinishCheckpoint()===null}),true);
 // Gesture dispatch exercises actual DOM listeners; physical iPhone gesture remains a manual test.
 const swipe=async(dx,dy,x=8)=>page.evaluate(({dx,dy,x})=>{
  const el=document.querySelector('#modal:not([hidden]) .modal-screen')||document.getElementById('app');
  const touch=(clientX,clientY)=>({identifier:1,clientX,clientY,target:el});
  const event=(type,touches,changedTouches)=>{const e=new Event(type,{bubbles:true,cancelable:true});Object.defineProperties(e,{touches:{value:touches},changedTouches:{value:changedTouches}});el.dispatchEvent(e)};
  const start=touch(x,240),end=touch(x+dx,240+dy);
  event('touchstart',[start],[start]);event('touchmove',[end],[end]);event('touchend',[],[end]);
 },{dx,dy,x});
 const restored=await page.evaluate(async()=>JSON.stringify(await Storage.getState()));
 await swipe(125,12,80);assert.equal(await page.locator('[data-action=finish-workout]').isVisible(),true,'not an edge gesture');
 await swipe(25,4);assert.equal(await page.locator('[data-action=finish-workout]').isVisible(),true,'short swipe must cancel');
 await swipe(110,120);assert.equal(await page.locator('[data-action=finish-workout]').isVisible(),true,'vertical gesture must not go back');
 await page.locator('[data-action=finish-workout]').click();await swipe(125,8);assert.ok(await page.locator('#modal').isHidden(),'swipe closes confirmation without saving');
 await swipe(125,8);assert.ok(await page.locator('[data-action=resume]').isVisible(),'swipe returns to workout overview');
 assert.equal(await page.evaluate(async()=>JSON.stringify(await Storage.getState())),restored,'swipe never changes workout data');
 await swipe(125,8);assert.ok(await page.locator('[data-action=resume]').isVisible(),'root swipe is a no-op');
 await page.locator('[data-action=resume]').click();
 await page.locator('[data-action=finish-workout]').click();await page.locator('[data-action=confirm-finish-workout]').click();
 await page.waitForFunction(()=>!S.draft&&!ui.mutationBusy);
 assert.equal(await page.evaluate(async()=>{const s=await Storage.getState();return s.workouts.filter(w=>w.id==='sample-draft').length===1}),true,'re-finishing must not duplicate history');
 console.log('PASS offline confirmation, persistent checkpoint restore, edge swipe and repeat finish without duplicate history');

 console.log('PASS all three supplied sprite sequences, offline workout save and one-shot celebration');

 assert.deepEqual(errors,[],'uncaught browser errors');
 }catch(e){console.error('scenario',scenario,'HTTP trace',JSON.stringify(requests));throw e}finally{await context.close();await fs.rm(profile,{recursive:true,force:true})}
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{if(server.listening)server.close()});
