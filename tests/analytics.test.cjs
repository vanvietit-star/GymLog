'use strict';
const assert=require('node:assert/strict'),A=require('../analytics.js');
const lib={x:{name:'Press',unit:'kg',reps:'8-12'},y:{name:'Plank',unit:'giây',reps:'30-45'}};
const plans={A:{ids:['x','y']},B:{ids:['x']},C:{ids:['x']}};
const set=(w,r,kind='working',d=true)=>({w,r,kind,d});
const ex=(id,unit,ss,targetWorking=2)=>({id,name:lib[id]?.name||id,unit,sets:ss,reps:lib[id]?.reps,targetWorking});
const w=(id,date,exercises,duration=60)=>({id,date,exercises,duration});
const state={workouts:[w('a','2026-11-24',[ex('x','kg',[set(20,8),set(20,9),set(99,99,'warmup')])]),w('b','2026-12-01',[ex('x','kg',[set(20,10),set(20,11)])]),w('c','2026-12-07',[ex('x','kg',[set(20,12),set(20,12),set(500,1,'working',false)]),ex('y','giây',[set(0,40)])]),w('d','2026-12-09',[ex('x','kg',[set(25,8)]),ex('y','giây',[set(0,45)])]),w('future','2026-12-11',[ex('x','kg',[set(100,10)])]),w('bad','2026-02-31',[ex('x','kg',[set(200,10)])]),w('warmup','2026-12-10',[ex('x','kg',[set(200,1,'warmup')])])],weights:[{date:'2026-11-24',kg:57},{date:'2026-12-09',kg:58},{date:'2026-12-11',kg:90}],draft:{exercises:[ex('x','kg',[set(100,10)])]}};
const opt={period:7,now:new Date(2026,11,10,12),lib,plans,cfg:{enabled:false},groupOf:e=>e.id==='x'?'Chest':'Core',countOf:()=>2,groups:['Chest','Core']};
const snapshot=JSON.stringify(state),d=A.build(state,opt);
assert.equal(d.summary.sessions,2);assert.equal(d.summary.sets,5);assert.equal(d.previous.sessions,1);assert.equal(d.previous.sets,2);assert.equal(d.consistency.count,2);assert.equal(d.lifetime,4);
assert.equal(d.muscle.actual.Chest,3);assert.equal(d.muscle.target.Chest,6);assert.equal(d.muscle.actual.Core,2);assert.equal(d.muscle.target.Core,2);
assert.equal(d.exercises.find(e=>e.id==='x').comparison.kind,'estimate');assert.equal(d.exercises.find(e=>e.id==='y').comparison.delta,5);assert.equal(d.prs.length,3);assert.equal(d.weight.last,58);assert.equal(d.weight.delta,null);assert.equal(d.activity.length,7);
assert.equal(JSON.stringify(state),snapshot);assert.equal(A.day('2026-02-31'),null);assert.equal(A.shift('2026-03-29',1),'2026-03-30');
const all=A.build(state,{...opt,period:'all'});assert.equal(all.summary.sessions,4);assert.equal(all.previous,null);assert.equal(all.weight.delta,1);assert.equal(all.weight.rate,.47);assert.equal(all.activity.length,90);
assert.equal(A.metricPoints(d.exercises.find(e=>e.id==='y'),'volume').length,0);
const e=A.series([w('q','2026-12-01',[ex('x','kg',[set(20,12)])]),w('r','2026-12-02',[ex('x','kg mỗi tay',[set(20,12)])])],lib);assert.equal(e.length,2);
assert.equal(A.compare({sets:[{w:20,r:8}]},{sets:[{w:20,r:12}]},'kg').delta,4);
const empty=A.build({workouts:[],weights:[]},opt);assert.equal(empty.summary.sessions,0);assert.equal(empty.prs.length,0);assert.equal(empty.exercises.length,0);
const weeks=['2026-11-23','2026-11-25','2026-11-27','2026-11-30','2026-12-02','2026-12-04','2026-12-07'].map(date=>({date}));assert.equal(A.consistency(weeks,'2026-12-10').streak,2);
assert.ok(!d.insights.some(i=>i.kind==='up'&&i.name==='Press'),'partial set must not recommend increase');
const strong={workouts:[w('old','2026-12-01',[ex('x','kg',[set(20,10),set(20,10)])]),w('last','2026-12-09',[ex('x','kg',[set(20,12),set(20,12)])])],weights:[]};assert.ok(!A.build(strong,opt).insights.some(i=>i.kind==='up'&&i.name==='Press'),'no increase without shared decision');assert.ok(A.build(strong,{...opt,suggestIncrease:()=> '20 → 21 kg'}).insights.some(i=>i.kind==='up'&&i.name==='Press'));assert.ok(!A.build(strong,{...opt,cfg:{enabled:true,phase:1},suggestIncrease:()=> '20 → 21 kg'}).insights.some(i=>i.kind==='up'&&i.name==='Press'));
const varied={workouts:[w('1','2026-12-01',[ex('x','kg',[set(20,12)])]),w('2','2026-12-05',[ex('x','kg',[set(20,11)])]),w('3','2026-12-09',[ex('x','kg',[set(20,10)])])],weights:[]};assert.ok(A.build(varied,opt).insights.some(i=>i.kind==='watch'));
const wt=A.weight([{date:'2026-11-28',kg:57},{date:'2026-12-01',kg:58},{date:'2026-12-01',kg:60},{date:'2026-12-08',kg:61}],'2026-12-10',30);assert.equal(wt.trend[1].y,58);assert.equal(wt.trend[2].y,61);
console.log('Analytics: 38 read-only checks passed');

const {test}=require('node:test');
const at=(workouts,extra={})=>A.build({workouts,weights:[]},{...opt,now:'2026-12-18',period:30,...extra});
const pair=(a,b,unit='kg')=>{
 const items=A.series([w('a','2026-12-01',[ex('x',unit,a.map(([kg,r])=>set(kg,r)))]),w('b','2026-12-17',[ex('x',unit,b.map(([kg,r])=>set(kg,r)))])],lib)[0].items;
 return A.compare(items[0],items[1],unit);
};
test('increased max load wins over unchanged or declining back-off sets',()=>{
 for(const r of [10,8]){
  const c=pair([[20,10],[20,10]],[[25,8],[20,r]]);
  assert.equal(c.kind,'estimate');assert.equal(c.delta,5);assert.equal(c.pct,18.8);
 }
 const c=pair([[30,8],[20,12]],[[32.5,8],[20,10]]);
 assert.equal(c.kind,'estimate');assert.equal(c.pct,8.3);
});
test('high-rep load comparison retains top reps and zero-safe percent',()=>{
 const c=pair([[10,15]],[[12.5,15]]);
 assert.ok(c,'high-rep load comparison must exist');assert.equal(c.kind,'maxLoad');assert.equal(c.from,10);assert.equal(c.to,12.5);assert.equal(c.pct,25);assert.equal(c.fromReps,15);assert.equal(c.toReps,15);
 const lateral=pair([[5,16],[5,15]],[[6,16],[6,15]],'kg mỗi tay');
 assert.equal(lateral.kind,'maxLoad');assert.equal(lateral.pct,20);assert.equal(lateral.toReps,16);
 const zero=pair([[0,15]],[[5,15]]);assert.equal(zero.kind,'maxLoad');assert.equal(zero.pct,null);
 const reps=pair([[0,8]],[[0,12]]);assert.equal(reps.kind,'sameLoad');assert.equal(reps.delta,4);
});
test('normalized decimal strings count in workouts, duration, volume and weight without mutation',()=>{
 const state={workouts:[w('comma','2026-12-18',[ex('x','kg',[set('25,5','10'),set('25,5',0),set('',12),set(99,5,'warmup'),set(10,8,'working',1)])],'58,5')],weights:[{date:'2026-12-18',kg:'57,5'}]};
 const before=JSON.stringify(state),s=A.build(state,{...opt,now:'2026-12-18'});
 assert.equal(s.summary.sessions,1);assert.equal(s.summary.sets,1);assert.equal(s.summary.minutes,58.5);assert.equal(s.summary.known,1);
 assert.equal(s.exercises[0].items[0].volume,255);assert.equal(s.weight.last,57.5);assert.equal(JSON.stringify(state),before);
});
test('weight metric preserves 8.75 kg',()=>{
 const e=A.series([w('p','2026-12-18',[ex('x','kg mỗi tay',[set(8.75,10)])])],lib)[0];
 assert.equal(A.metricPoints(e,'weight')[0].y,8.75);
});
test('weight change follows displayed trend, not raw endpoints',()=>{
 const weights=[60,60.2,60.1,59.9,60,61.8,60.4,60.5,60.4,62].map((kg,i)=>({kg,date:'2026-12-'+String(i<5?i+1:i+9).padStart(2,'0')}));
 const s=A.weight(weights,'2026-12-18',30);assert.equal(s.last,62);assert.equal(s.lastDate,'2026-12-18');assert.equal(s.trend.at(-1).y,61.02);assert.equal(s.delta,1.02);assert.equal(s.rate,.42);
 const short=A.weight(weights,'2026-12-18',7);assert.equal(short.rate,null);
 assert.equal(A.weight([{date:'2026-12-18',kg:60},{date:'2026-12-18',kg:62}],'2026-12-18',7).delta,null);
});
test('consistency counts distinct dates without changing workout totals or prior streak',()=>{
 const rows=['2026-12-14','2026-12-14','2026-12-16'].map((date,i)=>w('c'+i,date,[ex('x','kg',[set(20,10)])]));
 const s=at(rows);assert.equal(s.consistency.count,2);assert.equal(s.summary.sessions,3);
 assert.equal(A.consistency([...weeks,{date:'2026-12-07'},{date:'2026-12-07'}],'2026-12-10').streak,2);
});
test('insights expire when last log is old or supporting sample spans too long',()=>{
 const old=['2025-01-01','2025-01-02','2025-01-03','2025-01-04'].map((date,i)=>w('old'+i,date,[ex('x','kg',[set(20,12)])]));
 assert.equal(at(old).insights.length,0);
 const scattered=['2026-01-01','2026-03-01','2026-05-01','2026-12-17'].map((date,i)=>w('s'+i,date,[ex('x','kg',[set(20,12)])]));
 assert.ok(!at(scattered).insights.some(i=>i.kind==='hold'));
 const one=date=>[w('recent',date,[ex('x','kg',[set(20,12)])])];
 const boundary={suggestIncrease:()=> 'Tăng tạ'};
 assert.ok(at(one('2026-11-20'),boundary).insights.some(i=>i.kind==='up'&&i.date==='2026-11-20'));
 assert.ok(!at(one('2026-11-19'),boundary).insights.length);
});
test('watch survives six-slot limit and outranks numeric up for same exercise',()=>{
 const many=Array.from({length:7},(_,i)=>ex('up'+i,'kg',[set(20,12)]));
 const rows=[w('start','2026-12-14',many.concat(ex('warn','kg',[set(20,12)]))),w('mid','2026-12-16',[ex('warn','kg',[set(20,11)])]),w('last','2026-12-18',[ex('warn','kg',[set(20,10)])])];
 const s=at(rows,{suggestIncrease:()=> 'Gợi ý'}).insights;
 assert.equal(s[0].name,'Tập đều');assert.equal(s[1].kind,'watch');assert.equal(s[1].date,'2026-12-18');assert.equal(s.filter(i=>i.kind==='watch').length,1);assert.ok(s.length<=6);assert.ok(!s.some(i=>i.name==='warn'&&i.kind==='up'));
});
test('rolling muscle target comparison needs all A/B/C, not merely three workouts',()=>{
 const session=(id,date,planId)=>({...w(id,date,[ex('x','kg',[set(20,10)])]),planId});
 const rows=[session('A','2026-12-07','A'),session('B','2026-12-09','B'),session('C','2026-12-11','C')];
 const sun=at(rows,{now:'2026-12-13'}).muscle;assert.equal(sun.comparable,true);assert.equal(sun.sessions,3);
 const mon=at(rows,{now:'2026-12-14'}).muscle;assert.equal(mon.comparable,false);assert.equal(mon.sessions,2);assert.equal(mon.actual.Chest,2);
 const same=at([session('a','2026-12-14','A'),session('b','2026-12-16','A'),session('c','2026-12-18','A')]).muscle;assert.equal(same.comparable,false);
});
test('previous period coverage distinguishes missing history and recorded inactivity',()=>{
 const current=w('current','2026-12-18',[ex('x','kg',[set(20,10)])]);
 const past=date=>w('past',date,[ex('x','kg',[set(20,10)])]);
 assert.equal(at([past('2026-11-18'),current]).previousCovered,false);
 assert.equal(at([past('2026-10-20'),current]).previousCovered,true);
 assert.equal(at([past('2026-10-19'),current]).previous.sessions,0);
 assert.equal(at([past('2026-10-19'),current]).previousCovered,true);
});
test('PR count stays per exercise per workout, formatted weight PR omits redundant estimate',()=>{
 const prev=w('a','2026-12-01',[ex('x','kg',[set(7.5,12)]),ex('z','kg',[set(7.5,12)])]);
 const next=w('b','2026-12-18',[ex('x','kg',[set(8.75,12)]),ex('z','kg',[set(8.75,12)])]);
 const s=at([prev,next]);assert.equal(s.prs.length,2);assert.equal(new Set(s.prs.map(p=>p.workoutId)).size,1);
 assert.match(s.prs[0].description,/8,75/);assert.doesNotMatch(s.prs[0].description,/1RM/);
});
test('summary counts known durations without treating missing minutes as zero for average',()=>{
 const rows=[w('a','2026-12-01',[ex('x','kg',[set(10,10)])],119.6),w('b','2026-12-18',[ex('x','kg',[set(10,10)])],0)];
 const s=A.summary(rows);assert.equal(s.minutes,119.6);assert.equal(s.known,1);assert.equal(s.avg,120);
});

test('dashboard renders neutral maxLoad, exact values, coverage labels and preserves selection through empty period',()=>{
 const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
 const localLib={...lib,z:{name:'Lateral Raise',unit:'kg mỗi tay'}},localPlans={A:{ids:['x','y','z']},B:{ids:['x']},C:{ids:['y']}};
 const old='2026-12-01',newer='2026-12-09';
 const data={workouts:[
  {...w('u',old,[ex('x','kg',[set(20,10)]),ex('z','kg mỗi tay',[set(7.5,15)])],119.6),planId:'A'},
  {...w('v',newer,[ex('x','kg',[set(25,8)]),ex('z','kg mỗi tay',[set(8.75,15)])],0),planId:'B'}
 ],weights:[]};
 const handlers={},root={addEventListener:(kind,fn)=>handlers[kind]=fn};
 const ctx={document:{querySelector:()=>root,getElementById:()=>null},viewProgress:()=>'<fallback>',render:()=>{},S:data,GymAnalytics:{...A,build:(state,config)=>A.build(state,{...config,now:'2026-12-18'})},APP_VERSION:'test',ui:{tab:'progress'},LIB:localLib,PLANS:localPlans,Training:{config:()=>({enabled:true,phase:1}),count:()=>2},SET_GROUPS:{Chest:[],Core:[]},primarySetGroup:()=> 'Chest',ehtml:x=>String(x??'').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;'),fmt:x=>new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2}).format(x),humanDay:x=>x?x.split('-').reverse().join('/'):'—',chart:()=>'<svg></svg>',console};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..','analytics-ui.js'),'utf8'),ctx);
 const initial=ctx.viewProgress();
 assert.doesNotMatch(initial,/<fallback>/);assert.match(initial,/3 ngày tập\/tuần/);assert.match(initial,/2h 0m/);assert.match(initial,/1\/2 buổi có thời gian/);
 assert.match(initial,/Kỳ trước chưa đủ lịch sử/);assert.match(initial,/LƯỢT PR THEO BÀI/);assert.match(initial,/Mỗi cột là một tuần/);
 const click=(attr,v)=>{const key=attr.replace(/^data-/,'').replace(/-([a-z])/g,(_,s)=>s.toUpperCase());handlers.click({target:{closest:()=>({dataset:{[key]:v},hasAttribute:a=>a===attr})}});};
 click('data-an-tab','muscle');assert.match(ctx.viewProgress(),/Chưa đủ dữ liệu A\/B\/C/);
 click('data-an-tab','progress');const list=ctx.viewProgress();assert.match(list,/Tạ cao nhất 7,5 → 8,75 kg mỗi tay/);assert.match(list,/class="an-neutral">Tạ cao nhất/,'load-only metric must stay neutral, not a strength gain');
 const key=JSON.stringify(['z','kg mỗi tay']),period=v=>click('data-an-period',v);
 click('data-an-ex',key);assert.match(ctx.viewProgress(),/8,75/);handlers.change({target:{id:'an-ex',value:key}});
 period('7');assert.doesNotMatch(ctx.viewProgress(),/id="an-detail"/);assert.match(ctx.viewProgress(),/Chưa có bài tập trong kỳ/);
 period('30');assert.match(ctx.viewProgress(),/value="\[&quot;z&quot;,&quot;kg mỗi tay&quot;\]" selected/);
});
