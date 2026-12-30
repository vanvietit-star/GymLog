'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
async function run(read,assert){
 const release=read('release.js'),sw=read('sw.js'),html=read('index.html');
 const version=new Function(release+'\nreturn APP_VERSION')();
 assert.equal(version,'11.5.11');
 assert.ok(html.includes('Gym Log VIETNE v'+version+'</title>'));
 assert.ok(html.includes('VIETNE EDITION / V'+version));
 const refs=[...html.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)].map(x=>x[1]);
 const assets=JSON.parse(sw.match(/const ASSETS=(\[[^\n]*?\]);/)[1].replace(/'/g,'"'));
 assert.equal(assets.length,74);assert.ok(refs.every(x=>assets.includes(x)));
 assert.ok([...refs,...assets].filter(x=>/\?v=/.test(x)).every(x=>x.endsWith('?v='+version)));
 assert.ok(sw.includes("importScripts('./release.js?v="+version+"')"));
 for(const p of ['app.js','ui-v2.js','analytics-ui.js','dual-v11.js','sakuga.js']){
  const s=read(p);assert.ok(s.includes('APP_VERSION'),p);assert.ok(!/11\.4\.0|11\.4\.2|V10\.0|Gym Log v10\.0/.test(s),p+' stale literal');
 }
 for(const p of ['app.js','dual-v11.js','video-guide.js'])assert.ok(read(p).includes('Video cá nhân KHÔNG nằm trong backup ZIP/JSON'),p);
 assert.ok(read('dual-v11.js').includes("'gym-v'+APP_VERSION+':'+scope"));assert.ok(read('dual-v11.js').includes('registration?.waiting'));
 assert.ok(!sw.includes('skipWaiting'));
 const scope='https://example.test/GymLog/',current='gym-v'+version+':'+scope,legacy='gym-v11-dev-12:'+scope,old='gym-v11.5.3:'+scope,transient='gym-v11.5.4:'+scope,previous='gym-v11.5.5:'+scope,recent='gym-v11.5.6:'+scope,prior='gym-v11.5.7:'+scope,recentSprite='gym-v11.5.8:'+scope,priorSafety='gym-v11.5.9:'+scope,priorNavigation='gym-v11.5.10:'+scope,other='gym-v11-dev-12:https://example.test/other/',unrelated='unrelated:'+scope;
 const handlers={},deleted=[],opened=[],cached=[];let claimed=0;
 const self={registration:{scope},clients:{claim:async()=>{claimed++}},addEventListener:(k,fn)=>{handlers[k]=fn}};
 const caches={has:async n=>n===current,open:async n=>{opened.push(n);return{addAll:async a=>cached.push(...a.map(x=>x.url)),keys:async()=>cached.map(url=>({url})),match:async url=>cached.includes(url)?{}:undefined}},keys:async()=>[current,legacy,old,transient,previous,recent,prior,recentSprite,priorSafety,priorNavigation,other,unrelated],delete:async n=>{deleted.push(n);return true}};
 new Function('self','caches','Request','importScripts',release+'\n'+sw)(self,caches,class{constructor(url){this.url=url}},()=>{});
 let job;handlers.install({waitUntil:p=>{job=p}});await job;assert.deepEqual(opened,[current]);assert.deepEqual(cached,assets.map(x=>new URL(x,scope).href));handlers.activate({waitUntil:p=>{job=p}});await job;assert.deepEqual(deleted,[legacy,old,transient,previous,recent,prior,recentSprite,priorSafety,priorNavigation]);assert.equal(claimed,1);
 let reply;handlers.message({data:{type:'GYMLOG_CACHE_STATUS'},ports:[{postMessage:v=>{reply=v}}],waitUntil:p=>{job=p}});await job;assert.equal(reply.version,version);assert.equal(reply.complete,true);assert.equal(reply.count,74);
 // If the cache disappears between install and activate, repopulate before deleting anything old.
 cached.length=0;deleted.length=0;handlers.activate({waitUntil:p=>{job=p}});await job;assert.equal(cached.length,74);assert.deepEqual(deleted,[legacy,old,transient,previous,recent,prior,recentSprite,priorSafety,priorNavigation]);assert.equal(claimed,2);
 return 'release/cache/warning checks passed';
}
if(require.main===module)run(p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8'),assert).then(console.log).catch(e=>{console.error(e);process.exitCode=1});
module.exports=run;
