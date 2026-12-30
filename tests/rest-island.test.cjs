'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test');
const fs=require('node:fs'),path=require('node:path');
// Load the real browser module; fake only the OS URL handoff, device clock and device-local storage.
const filename=path.join(__dirname,'..','rest-island.js');
function fixture(iphone=true,initial=new Map()){
 let now=100000,blocked=false;const urls=[];
 const storage={getItem:k=>initial.get(k)??null,setItem:(k,v)=>initial.set(k,v),removeItem:k=>initial.delete(k)};
 const ctx={navigator:{userAgent:iphone?'iPhone':'Desktop'},location:{set href(url){if(blocked)throw Error('blocked');urls.push(new URL(url))}},localStorage:storage,Date:{now:()=>now}};
 // A missing feature behaves as disabled so RED is a failing assertion (not a missing import error).
 if(fs.existsSync(filename))new Function('window','Date',fs.readFileSync(filename,'utf8'))(ctx,ctx.Date);
 const api=ctx.RestIsland??{mode:()=> 'off',setMode:()=>false,sync:()=>false,pending:()=>false};
 return {api,ctx,urls,initial,time:v=>now=v,block:v=>blocked=v,inputs:()=>urls.map(u=>u.searchParams.get('text'))};
}
test('off by default and desktop never launch; auto starts for correct remaining seconds',()=>{
 const f=fixture();assert.equal(f.api.mode(),'off');f.api.sync(250000);assert.equal(f.urls.length,0);
 const desktop=fixture(false);desktop.api.setMode('auto');desktop.api.sync(250000);assert.equal(desktop.urls.length,0);
 f.api.setMode('auto');assert.equal(f.api.sync(250000),true);assert.deepEqual(f.inputs(),['150']);assert.equal(f.urls[0].protocol,'shortcuts:');assert.equal(f.urls[0].hostname,'run-shortcut');assert.equal(f.urls[0].searchParams.get('name'),'GymLog Rest Timer');
});
test('manual mode requires explicit launch, duplicates are suppressed and retry is available',()=>{
 const f=fixture();f.api.setMode('manual');f.api.sync(250000);assert.equal(f.urls.length,0);f.time(109000);assert.equal(f.api.sync(250000,true),true);assert.deepEqual(f.inputs(),['141']);f.api.sync(250000);assert.equal(f.urls.length,1);f.api.sync(250000,true);assert.equal(f.urls.length,2);
});
test('adjust only a pending request, early stop sends zero once, no cancel after expiry',()=>{
 const f=fixture();f.api.setMode('auto');f.api.sync(0);assert.equal(f.urls.length,0);f.api.sync(250000);f.time(110000);f.api.sync(280000);f.api.sync(0);f.api.sync(0);assert.deepEqual(f.inputs(),['150','170','0']);
 f.api.sync(250000);f.time(300000);f.api.sync(0);assert.deepEqual(f.inputs(),['150','170','0','140']);
});
test('mode and pending handoff survive reload, disabling sends stop only when necessary',()=>{
 const f=fixture();f.api.setMode('auto');f.api.sync(250000);const g=fixture(true,f.initial);assert.equal(g.api.mode(),'auto');assert.equal(g.api.pending(),true);g.api.setMode('off');assert.deepEqual(g.inputs(),['0']);assert.equal(g.api.mode(),'off');assert.equal(g.api.pending(),false);g.api.setMode('off');assert.equal(g.urls.length,1);
});
test('blocked handoff does not mark a request as successful or throw; invalid deadlines never launch',()=>{
 const f=fixture();f.api.setMode('auto');f.block(true);assert.equal(f.api.sync(250000),false);assert.equal(f.api.pending(),false);f.block(false);assert.equal(f.api.sync(250000,true),true);f.api.sync(NaN);f.api.sync(Infinity);f.api.sync(10000000000);assert.deepEqual(f.inputs(),['150']);
});

function workoutFixture(){
 const f=fixture();f.time(Date.now());f.ctx.scrollY=0;f.ctx.scrollTo=()=>{};f.api.setMode('auto');
 const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');const source=read('app.js'),prefix=source.slice(0,source.indexOf("$('#app').addEventListener('input'"));
 let fail=false;const persisted=[];
 const api=new Function('Storage','window','scrollTo','confirm',read('release.js')+'\n'+read('training.js')+'\n'+prefix+`
 render=()=>{};notify=()=>{};drawTimer=()=>{};persist=async()=>Storage.save(S);
 modal=(html,type)=>{ui.modalType=type};closeModal=()=>{ui.modalType=''};
 S={version:10,workouts:[],shooting:[],weights:[],settings:{},draft:{id:'draft',planName:'Full Body A',planId:'A',startedAt:Date.now(),exercises:[fromCatalog('biceps',2)]},timerUntil:0};
 S.draft.exercises[0].sets[0]={w:'6',r:'12',d:false,kind:'working'};
 return {act,state:S};
 `)({save:s=>{if(fail)return false;persisted.push(JSON.parse(JSON.stringify(s)));return true}},f.ctx,()=>{},()=>true);
 return {...f,...api,persisted,fail:v=>fail=v,click:(action,data={})=>api.act({dataset:{action,...data}})};
}
test('real workout handlers save the set before requesting iOS, then stop after saving early rest exit',async()=>{
 const f=workoutFixture();await f.click('toggle-set',{i:'0',j:'0'});assert.equal(f.persisted[0].draft.exercises[0].sets[0].d,true);assert.ok(f.state.timerUntil>Date.now());assert.equal(f.urls.length,1);assert.ok(Number(f.inputs()[0])>=89);await f.click('timer-stop');assert.equal(f.persisted.at(-1).timerUntil,0);assert.equal(f.state.timerUntil,0);assert.equal(f.inputs().at(-1),'0');
});
test('failed workout persistence never requests native start; failed stop leaves timers alone',async()=>{
 const f=workoutFixture();f.fail(true);await f.click('toggle-set',{i:'0',j:'0'});assert.equal(f.state.draft.exercises[0].sets[0].d,false);assert.equal(f.urls.length,0);f.fail(false);await f.click('toggle-set',{i:'0',j:'0'});const old=f.state.timerUntil;f.fail(true);await f.click('timer-stop');assert.equal(f.state.timerUntil,old);assert.equal(f.urls.length,1);
});
test('manual retry is available without changing stored workout; confirmed cancellation requests iOS stop',async()=>{
 const f=workoutFixture();f.api.setMode('manual');await f.click('toggle-set',{i:'0',j:'0'});assert.equal(f.urls.length,0);const snapshot=JSON.stringify(f.state);await f.click('rest-island-sync');assert.equal(f.urls.length,1);assert.equal(JSON.stringify(f.state),snapshot);await f.click('cancel-workout');assert.equal(f.state.draft,null);assert.equal(f.inputs().at(-1),'0');
});
