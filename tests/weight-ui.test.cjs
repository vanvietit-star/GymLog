'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),A=require('../analytics.js');
const setup=weights=>{
 const inert=()=>{},root={addEventListener:inert};
 const ctx={document:{getElementById:()=>root,addEventListener:inert},render:inert,viewHome:inert,viewWorkout:inert,viewHistory:inert,viewProgress:inert,viewShoot:inert,viewWeight:inert,drawTimer:inert,S:null,APP_VERSION:'test',GymAnalytics:A,localDay:()=> '2026-12-20',ehtml:x=>String(x??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'),fmt:x=>new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2}).format(x),humanDay:x=>x.split('-').reverse().join('/'),smartNumber:x=>typeof x==='number'?x:typeof x==='string'&&/^\d+(?:[.,]\d+)?$/.test(x)?Number(x.replace(',','.')):NaN,b:()=>'<button></button>',chart:()=>'<svg class="legacy-chart"></svg>',weightTrend:()=>[]};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..','ui-v2.js'),'utf8'),ctx);
 ctx.S={weights};return ctx.viewWeight();
};
const points=(html,series)=>[...html.matchAll(new RegExp('<circle class="weight-'+series+'-dot" data-date="([^"]+)" data-value="([^"]+)" cx="([^"]+)" cy="([^"]+)"','g'))].map(([,date,value,x,y])=>({date,value:Number(value),x:Number(x),y:Number(y)}));
const rec=(date,kg,id=date)=>({id,date,kg});
test('weight page plots actual readings and canonical trend on true calendar-day spacing',()=>{
 const data=[rec('2026-12-20',59.4),rec('2026-12-15',58.5),rec('2026-12-17','59,2')],before=JSON.stringify(data),s=setup(data);
 assert.match(s,/Cân thực tế/);assert.match(s,/Trung bình 7 ngày/);assert.match(s,/59,4/);assert.match(s,/59,03/);assert.doesNotMatch(s,/legacy-chart/);
 const raw=points(s,'raw'),trend=points(s,'trend');
 assert.deepEqual(raw.map(p=>p.value),[58.5,59.2,59.4]);
 assert.deepEqual(trend.map(p=>p.value),[58.5,58.85,59.03]);
 assert.deepEqual(raw.map(p=>p.x),trend.map(p=>p.x));
 assert.ok(Math.abs((raw[1].x-raw[0].x)/(raw[2].x-raw[1].x)-2/3)<0.002,'15→17 and 17→20 must be spaced 2:3');
 assert.match(s,/15\/12/);assert.match(s,/17\/12/);assert.match(s,/20\/12/);
 assert.equal(JSON.stringify(data),before);
});
test('weight chart handles no data, one day, duplicate-day imports and flat values',()=>{
 assert.match(setup([]),/Chưa có dữ liệu cân nặng/);
 let s=setup([rec('2026-12-20',59.4)]);assert.equal(points(s,'raw').length,1);assert.equal(points(s,'trend').length,1);assert.doesNotMatch(s,/NaN|Infinity/);
 s=setup([rec('2026-12-18',58,'a'),rec('2026-12-18',60,'b'),rec('2026-12-20',61,'c')]);const raw=points(s,'raw'),trend=points(s,'trend');
 assert.equal(raw.length,3);assert.equal(raw[0].x,raw[1].x);assert.deepEqual(trend.map(p=>p.value),[59,60]);assert.doesNotMatch(s,/NaN|Infinity/);
 s=setup([rec('2026-12-15',60),rec('2026-12-20',60)]);assert.doesNotMatch(s,/NaN|Infinity/);assert.ok((s.match(/class="weight-grid-line"/g)||[]).length<=6);
});
test('weight chart limits output to 40 distinct recent dates and retains prior dates for smoothing',()=>{
 const data=Array.from({length:42},(_,i)=>rec(A.shift('2026-12-20',i-41),50+i/10));
 const s=setup(data),raw=points(s,'raw'),trend=points(s,'trend');
 assert.equal(raw.length,40);assert.equal(trend.length,40);assert.equal(raw[0].date,data[2].date);assert.equal(trend[0].value,50.1);assert.equal(trend.at(-1).value,53.8);
});
