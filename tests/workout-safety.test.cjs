'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{test}=require('node:test');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const source=read('app.js'),prefix=source.slice(0,source.indexOf("$('#app').addEventListener('input'"));
function fixture(){
 let writes=[],fail=false,diskCheckpoint=null,now=Date.now();
 const api=new Function('Storage','window','scrollTo','confirm','prompt',read('release.js')+'\n'+read('training.js')+'\n'+prefix+`
 let markup='';render=()=>{};notify=()=>{};
 modal=(html,type)=>{markup=html;ui.modalType=type};closeModal=()=>{markup='';ui.modalType=''};
 persist=async(added=[],removed=[],checkpoint)=>Storage.save(S,checkpoint);
 return {act,startWorkout,ui,getState:()=>S,setState:s=>S=s,markup:()=>markup,fromCatalog};
 `)({uid:()=> 'workout-1',save:(s,cp)=>{if(fail)return false;writes.push(JSON.parse(JSON.stringify(s)));if(cp!==undefined)diskCheckpoint=cp===null?null:JSON.parse(JSON.stringify(cp));return true;}},{scrollY:0,scrollTo(){}},()=>{},()=>true,()=>'60');
 const state={version:10,workouts:[],shooting:[],weights:[{id:'weight-1',date:'2026-12-28',kg:59}],settings:{},draft:null,timerUntil:0};
 api.setState(state);api.startWorkout('A');
 const ex=state.draft.exercises[0];ex.sets[0]={w:'10',r:'10',d:true,kind:'working'};ex.sets[1]={w:'12,5',r:'8',d:false,kind:'working'};
 state.timerUntil=now+120000;
 const snapshot=JSON.parse(JSON.stringify(state.draft));
 return {api,state,snapshot,action:(a,id)=>api.act({dataset:{action:a,...(id?{id}:{} )}}),writes,checkpoint:()=>diskCheckpoint,setFail:x=>fail=x};
}
test('first finish tap opens confirmation, leaves draft, pending set and timer untouched',async()=>{
 const f=fixture(),before=JSON.stringify(f.state),count=f.writes.length;
 await f.action('finish-workout');assert.equal(JSON.stringify(f.state),before);assert.equal(f.writes.length,count);
 assert.equal(f.api.ui.modalType,'finish-workout');assert.match(f.api.markup(),/1\s*\/\s*12/);
 await f.action('close-modal');assert.equal(JSON.stringify(f.state),before);
});
test('confirmed finish saves checked sets and exact checkpoint; restoring uses the same ID and preserves untouched data',async()=>{
 const f=fixture();await f.action('finish-workout');await f.action('confirm-finish-workout','workout-1');
 assert.equal(f.state.draft,null);assert.equal(f.state.workouts.length,1);assert.equal(f.state.workouts[0].exercises[0].sets.length,1);
 assert.deepEqual(f.checkpoint().draft,f.snapshot);const cp=f.checkpoint();
 f.api.ui.finishCheckpoint=cp; // Simulates loading the separately stored checkpoint after reload.
 await f.action('resume-finished-workout','workout-1');assert.deepEqual(f.state.draft,f.snapshot);assert.equal(f.state.workouts.length,0);assert.equal(f.state.timerUntil,cp.timerUntil);
 assert.equal(f.state.weights[0].kg,59);assert.equal(f.checkpoint(),null);
 await f.action('resume-finished-workout','workout-1');assert.equal(f.state.workouts.length,0);assert.deepEqual(f.state.draft,f.snapshot);
 await f.action('finish-workout');await f.action('confirm-finish-workout','workout-1');assert.equal(f.state.workouts.length,1);assert.equal(f.state.workouts[0].id,'workout-1');
});
test('unconfirmed and stale confirm cannot save; failed finish and failed restore preserve prior state',async()=>{
 const f=fixture(),before=JSON.stringify(f.state);
 await f.action('confirm-finish-workout','workout-1');assert.equal(JSON.stringify(f.state),before);
 await f.action('finish-workout');await f.action('confirm-finish-workout','wrong-id');assert.equal(JSON.stringify(f.state),before);
 f.setFail(true);await f.action('confirm-finish-workout','workout-1');assert.equal(JSON.stringify(f.state),before);assert.equal(f.checkpoint(),null);
 f.setFail(false);await f.action('finish-workout');await f.action('confirm-finish-workout','workout-1');const saved=JSON.stringify(f.state),cp=f.checkpoint();
 f.setFail(true);await f.action('resume-finished-workout','workout-1');assert.equal(JSON.stringify(f.state),saved);assert.deepEqual(f.checkpoint(),cp);
});
test('restore rejects altered history, active draft, or expired checkpoint',async()=>{
 const f=fixture();await f.action('finish-workout');await f.action('confirm-finish-workout','workout-1');
 const cp=f.checkpoint();assert.ok(cp);f.state.workouts[0].duration+=1;
 await f.action('resume-finished-workout','workout-1');assert.equal(f.state.draft,null);
 f.state.workouts[0].duration-=1;f.state.draft={...f.snapshot,id:'new'};
 await f.action('resume-finished-workout','workout-1');assert.equal(f.state.draft.id,'new');
 f.state.draft=null;f.api.ui.finishCheckpoint={...cp,createdAt:Date.now()-86400000};
 await f.action('resume-finished-workout','workout-1');assert.equal(f.state.draft,null);assert.equal(f.state.workouts.length,1);
});
test('full working set completion still requires confirmation; no working sets cannot finish',async()=>{
 const f=fixture();for(const ex of f.state.draft.exercises)for(const set of ex.sets){set.w='6';set.r='10';set.d=true}
 const before=JSON.stringify(f.state);await f.action('finish-workout');assert.equal(JSON.stringify(f.state),before);assert.match(f.api.markup(),/12\s*\/\s*12/);
 await f.action('close-modal');
 for(const ex of f.state.draft.exercises)for(const set of ex.sets)set.d=false;
 await f.action('finish-workout');assert.equal(f.api.ui.modalType,'');assert.equal(f.state.workouts.length,0);
});
