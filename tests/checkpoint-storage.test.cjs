'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{test}=require('node:test');
test('finish checkpoint writes and clears in the same readwrite transaction without altering exported state',async()=>{
 const rows=new Map(),transactions=[];
 const db={transaction(stores,mode){const operations=[];const tx={operations,objectStore(name){return {put(v,k){operations.push([name,'put',k,v])},delete(k){operations.push([name,'delete',k])}}}};transactions.push(tx);return tx}};
 const idb={open(){const r={result:db};queueMicrotask(()=>r.onsuccess());return r}};
 const store=new Function('indexedDB','TextEncoder','TextDecoder','navigator',fs.readFileSync(path.join(__dirname,'../storage.js'),'utf8')+'\nreturn Storage;')(idb,TextEncoder,TextDecoder,{});
 const state=store.fresh(),cp={draft:{id:'saved'},createdAt:100,signature:'old',timerUntil:90};
 const settle=async(p,n)=>{for(let i=0;i<100&&(transactions.length<n||typeof transactions[n-1]?.oncomplete!=="function");i++)await Promise.resolve();assert.equal(transactions.length,n);const tx=transactions[n-1];for(const [name,op,key,value] of tx.operations){if(op==='put')rows.set(key,value);else rows.delete(key)}tx.oncomplete();await p;return tx};
 let tx=await settle(store.write(state,[],[],null,cp),1);
 assert.deepEqual(tx.operations.map(x=>x.slice(0,3)),[['kv','put','main'],['kv','put','last-finished-workout']]);assert.deepEqual(rows.get('last-finished-workout'),cp);assert.equal(rows.get('main').finishCheckpoint,undefined);
 await settle(store.write(state),2);assert.deepEqual(rows.get('last-finished-workout'),cp);
 tx=await settle(store.write(state,[],[],null,null),3);assert.deepEqual(tx.operations.map(x=>x.slice(0,3)),[['kv','put','main'],['kv','delete','last-finished-workout']]);assert.equal(rows.has('last-finished-workout'),false);
});
test('merging a backup containing the reopened workout ID preserves the active draft instead of adding duplicate history',async()=>{
 const rows=new Map(),idb={open(){const db={transaction(stores,mode){const tx={objectStore(){return {
 getAll(){const r={result:[]};queueMicrotask(()=>r.onsuccess());return r},
 put(v,k){rows.set(k,v);queueMicrotask(()=>tx.oncomplete?.())},delete(k){rows.delete(k)}
 }}};return tx}};const r={result:db};queueMicrotask(()=>r.onsuccess());return r}};
 const store=new Function('indexedDB','TextEncoder','TextDecoder','navigator',fs.readFileSync(path.join(__dirname,'../storage.js'),'utf8')+'\nreturn Storage;')(idb,TextEncoder,TextDecoder,{});
 const draft={id:'same',startedAt:1,exercises:[{id:'biceps',name:'Curl',sets:[{d:true,w:6,r:10}]}]};
 const state={...store.fresh(),draft};
 const backup={...store.fresh(),workouts:[{...draft,date:'2026-12-28',duration:1},{...draft,id:'other',date:'2026-12-27',duration:1}]};
 const result=await store.replaceOrMerge(state,{state:backup,photos:[]},'merge');
 assert.deepEqual(result.draft,draft);assert.deepEqual(result.workouts.map(w=>w.id),['other']);assert.deepEqual(rows.get('main').draft,draft);
});
