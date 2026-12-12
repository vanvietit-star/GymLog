'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
async function run(source){
 const snapshots=[],txs=[];let opens=0,connections=[];
 const indexedDB={open(){opens++;const db={closed:false,close(){this.closed=true},transaction(){if(this.closed){const e=Error('closed');e.name='InvalidStateError';throw e}const tx={objectStore(){return{put(v,key){if(key==='main')snapshots.push(v)},delete(){}}}};txs.push(tx);return tx}};connections.push(db);const r={result:db};Promise.resolve().then(()=>r.onsuccess());return r}};
 const api=new Function('indexedDB','TextEncoder','TextDecoder','navigator',source+'\nreturn Storage;')(indexedDB,TextEncoder,TextDecoder,{});
 const wait=async n=>{for(let i=0;i<100&&txs.length<n;i++)await Promise.resolve();assert.equal(txs.length,n)};
 const state=api.fresh();state.workouts=[{id:'first'}];const p=api.write(state);state.workouts[0].id='later';await wait(1);assert.equal(snapshots[0].workouts[0].id,'first');txs[0].oncomplete();await p;
 connections[0].closed=true;const q=api.write(state);await wait(2);assert.equal(opens,2);txs[1].oncomplete();await q;
 connections[1].onclose();const r=api.write(state);await wait(3);assert.equal(opens,3);txs[2].oncomplete();await r;
 const rejected=api.write(state);const observed=rejected.then(()=>false,e=>e.name==='QuotaExceededError');await wait(4);const err=Error('quota');err.name='QuotaExceededError';txs[3].error=err;txs[3].onabort();assert.equal(await observed,true);const after=api.write(state);await wait(5);txs[4].oncomplete();await after;
 return 9;
}
if(require.main===module)run(fs.readFileSync(path.join(__dirname,'../storage.js'),'utf8')).then(n=>console.log(n+' storage checks passed')).catch(e=>{console.error(e);process.exitCode=1});
module.exports=run;
