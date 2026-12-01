'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const src=read('app.js'),app=src.slice(0,src.indexOf("$('#app').addEventListener('input'"));
const {PLANS,LIB,Training,weeklyMuscleSets,primarySetGroup}=new Function(read('training.js')+'\n'+app+'\nreturn {PLANS,LIB,Training,weeklyMuscleSets:typeof weeklyMuscleSets===\'function\'?weeklyMuscleSets:null,primarySetGroup:typeof primarySetGroup===\'function\'?primarySetGroup:null};')();
const meta=JSON.parse(read('guide-v3.js').match(/const META=(\{[^\n]+\});/)[1]);
const groups=['Ngực','Xô (kéo dọc)','Lưng (kéo ngang)','Vai giữa','Vai sau','Vai (đẩy)','Tay trước','Tay sau','Chân / mông','Core','Khác / chưa phân loại'];
const expected={A:['chest-machine','lat-pulldown','leg-press','lateral-raise','triceps','biceps'],B:['incline-db','rdl','lat-pulldown','goblet-squat','lateral-raise','biceps'],C:['chest-machine','cable-row','leg-press','pec-deck','rear-delt','triceps']};
const expectedRest={'chest-machine':150,'lat-pulldown':150,'leg-press':150,'lateral-raise':90,triceps:90,biceps:90,'incline-db':150,rdl:180,'goblet-squat':150,'cable-row':150,'pec-deck':90,'rear-delt':90};
for(const [key,p] of Object.entries(PLANS)){
 assert.deepEqual(p.ids,expected[key],key+' exercise order');
 assert.equal(p.ids.length,6,key+' six exercises');
 assert.equal(new Set(p.ids).size,6,key+' duplicate exercise');
 assert.ok(p.ids.filter(id=>LIB[id]?.sets===3).length>=3,key+' enough 3-set exercises');
 for(const id of p.ids){assert.ok(LIB[id],id+' catalog');assert.ok(fs.existsSync(path.join(root,'guides',id+'.svg')),id+' SVG');assert.ok(meta[id]?.variant&&meta[id]?.primary?.length,id+' metadata');assert.equal(Training.rest(id),expectedRest[id],id+' rest');assert.equal(LIB[id].rest,expectedRest[id],id+' LIB rest');}
 for(const level of [12,13,14,15]){const cfg={enabled:true,phase:2,level},exercises=p.ids.map(id=>({id,targetWorking:Training.count(id,p.ids,LIB,cfg),sets:Array.from({length:Training.count(id,p.ids,LIB,cfg)},()=>({d:true,kind:'working'}))}));assert.equal(exercises.reduce((s,e)=>s+e.sets.length,0),level,key+' phase 2 level '+level);assert.ok(Training.qualifies({planId:key,trainingSnapshot:{...cfg,target:level},exercises},cfg),key+' phase 2 qualifies '+level);}
 assert.equal(p.ids.reduce((s,id)=>s+Training.count(id,p.ids,LIB,{enabled:true,phase:3,level:15}),0),15,key+' phase 3 total');
 assert.equal(p.ids.reduce((s,id)=>s+Training.count(id,p.ids,LIB,{enabled:false}),0),15,key+' standard total');
}
assert.equal(Object.keys(LIB).length,24);for(const id of ['plank','dead-bug','calf','leg-curl','machine-shoulder'])assert.ok(LIB[id],id+' retained');
assert.ok(primarySetGroup&&weeklyMuscleSets,'read-only weekly set grouping');
for(const id of Object.keys(LIB))assert.notEqual(primarySetGroup({id}),'Khác / chưa phân loại',id+' classified');
const table=groups.map(group=>({group,A:0,B:0,C:0,week:0}));
for(const [key,p] of Object.entries(PLANS))for(const id of p.ids){const row=table.find(x=>x.group===primarySetGroup({id}));assert.ok(row,id+' group');row[key]+=Training.count(id,p.ids,LIB,{enabled:true,phase:3,level:15});row.week=row.A+row.B+row.C;}
const totals=Object.fromEntries(table.map(r=>[r.group,r.week]));
assert.equal(totals['Ngực'],11);assert.equal(totals['Xô (kéo dọc)'],6);assert.equal(totals['Lưng (kéo ngang)'],3);assert.equal(totals['Vai giữa'],4);assert.equal(totals['Vai sau'],2);assert.equal(totals['Tay trước'],4);assert.equal(totals['Tay sau'],4);assert.equal(totals['Chân / mông'],11);assert.equal(table.reduce((s,r)=>s+r.week,0),45);
assert.ok(Object.values(totals).every(v=>v<=totals['Ngực']));assert.ok(totals['Xô (kéo dọc)']+totals['Lưng (kéo ngang)']<=totals['Ngực']);
console.table(table.filter(x=>x.week));
const now=new Date(2026,11,1,18),sample=[{date:'2026-11-25',exercises:[{id:'biceps',sets:[{d:true},{d:true,kind:'warmup'},{d:false}]}]},{date:'2026-11-24',exercises:[{id:'biceps',sets:[{d:true}]}]},{date:'2026-12-01',exercises:[{id:'chest-machine',sets:[{d:true,kind:'working'},{d:true}]},{id:'legacy-x',sets:[{d:true}]}]},{date:'2026-12-02',exercises:[{id:'biceps',sets:[{d:true}]}]}];
const snapshot=JSON.stringify(sample),counts=weeklyMuscleSets(sample,now);assert.equal(counts['Tay trước'],1);assert.equal(counts['Ngực'],2);assert.equal(counts['Khác / chưa phân loại'],1);assert.equal(JSON.stringify(sample),snapshot,'no history mutation');
console.log('Plans: A/B/C, guides, rest, progression, weekly volume and read-only 7-day counts verified');
