'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
async function run(training,app){
 const prefix=app.slice(0,app.indexOf("$('#app').addEventListener('input'"));
 let htmlWrites=0;const value={textContent:''},dock={hidden:true,querySelector:()=>htmlWrites?value:null,set innerHTML(s){htmlWrites++}};
 const api=new Function('Storage','window','scrollTo','confirm','document',training+'\n'+prefix+'\nconst pending=[];persist=()=>new Promise(r=>pending.push(r));render=()=>{};notify=()=>{};return {act,drawTimer,fromCatalog,setState:s=>S=s,ui,release:ok=>pending.splice(0).forEach(r=>r(ok))};')({uid:()=>String(Math.random())},{scrollY:0,scrollTo(){}},()=>{},()=>true,{querySelector:()=>dock});
 const ex=api.fromCatalog('biceps',2);ex.sets[0]={w:'5',r:'10',d:false,kind:'working'};
 const s={workouts:[],shooting:[],weights:[],settings:{},timerUntil:0,draft:{exercises:[ex]}};
 api.setState(s);api.ui.tab='home';
 const btn=a=>({dataset:{action:a,i:'0',j:'0'}});
 const p=api.act(btn('toggle-set')),q=api.act(btn('toggle-set'));assert.equal(ex.sets[0].d,true);api.release(true);await Promise.all([p,q]);
 const p2=api.act(btn('add-set')),q2=api.act(btn('add-set'));assert.equal(ex.sets.length,3);api.release(true);await Promise.all([p2,q2]);
 const p3=api.act(btn('remove-set'));api.release(false);await p3;assert.equal(ex.sets.length,3);
 api.drawTimer();api.drawTimer();assert.equal(htmlWrites,1);assert.ok(value.textContent.includes(':'));
 return 5;
}
if(require.main===module){const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');run(read('training.js'),read('app.js')).then(n=>console.log(n+' interaction checks passed')).catch(e=>{console.error(e);process.exitCode=1})}
module.exports=run;
