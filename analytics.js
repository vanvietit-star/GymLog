/* VIETNE analytics: pure read-only functions; no DOM, storage or network. */
const GymAnalytics=(()=>{
'use strict';
const DAY=86400000, periods=[7,30,90,'all'], positive=x=>Number.isFinite(Number(x))&&Number(x)>0;
function day(value){if(value instanceof Date){if(!Number.isFinite(value.getTime()))return null;return value.getFullYear()+'-'+String(value.getMonth()+1).padStart(2,'0')+'-'+String(value.getDate()).padStart(2,'0');}
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;
 const n=Date.parse(value+'T00:00:00Z');return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===value?value:null;}
const numDay=d=>Date.parse(d+'T00:00:00Z')/DAY;
const shift=(d,n)=>new Date((numDay(d)+n)*DAY).toISOString().slice(0,10);
const monday=d=>shift(d,-((new Date(d+'T00:00:00Z').getUTCDay()+6)%7));
const finite=x=>Number.isFinite(Number(x))&&Number(x)>=0;
const arr=x=>Array.isArray(x)?x:[];
const sets=ex=>arr(ex?.sets).filter(s=>s?.d===true&&s.kind!=='warmup'&&positive(s.r)&&finite(s.w??0));
function workouts(input,today){return arr(input).filter(w=>w&&day(w.date)&&w.date<=today&&arr(w.exercises).some(e=>sets(e).length)).slice().sort((a,b)=>a.date.localeCompare(b.date)||((Number(a.startedAt)||0)-(Number(b.startedAt)||0)));}
function range(rows,today,p){const from=p==='all'?null:shift(today,1-p);return rows.filter(w=>w.date<=today&&(!from||w.date>=from));}
const round=(x,n=1)=>Number(x.toFixed(n));
function summary(rows){const minutes=rows.reduce((n,w)=>n+(positive(w.duration)?Number(w.duration):0),0),known=rows.filter(w=>positive(w.duration)).length;return {sessions:rows.length,sets:rows.reduce((n,w)=>n+arr(w.exercises).reduce((t,e)=>t+sets(e).length,0),0),minutes,avg:known?round(minutes/known,0):null};}
function consistency(rows,today,goal=3){const counts=new Map();for(const w of rows){const key=monday(w.date);counts.set(key,(counts.get(key)||0)+1);}
 const current=monday(today),count=counts.get(current)||0;let streak=count>=goal?1:0,cursor=shift(current,-7);while((counts.get(cursor)||0)>=goal){streak++;cursor=shift(cursor,-7);}
 return {count,goal,streak};}
function activity(rows,today,p){const n=p==='all'?90:p,counts=new Map();for(const w of rows)counts.set(w.date,(counts.get(w.date)||0)+1);return Array.from({length:n},(_,i)=>{const date=shift(today,i+1-n);return {date,count:counts.get(date)||0};});}
function unitOf(e,lib){const saved=typeof e.unit==='string'&&e.unit.trim();return saved||lib[e.id]?.unit||'unknown';}
const loaded=u=>u==='kg'||u==='kg mỗi tay';
function series(rows,lib){const map=new Map();
 for(const w of rows){const grouped=new Map();
 for(const e of arr(w.exercises)){const ss=sets(e);if(!ss.length)continue;
 const id=typeof e.id==='string'&&e.id?e.id:'unknown:'+String(e.name||'Bài cũ'),unit=unitOf(e,lib),key=JSON.stringify([id,unit]);if(!grouped.has(key))grouped.set(key,{id,unit,name:lib[id]?.name||String(e.name||'Bài cũ'),sets:[]});grouped.get(key).sets.push(...ss);}
 for(const [key,g] of grouped){if(!map.has(key))map.set(key,{key,id:g.id,unit:g.unit,name:g.name,items:[]});
 const ss=g.sets.map(s=>({w:Number(s.w)||0,r:Number(s.r)})),maxW=Math.max(...ss.map(s=>s.w)),maxR=Math.max(...ss.map(s=>s.r));
 const atMax=Math.max(...ss.filter(s=>s.w===maxW).map(s=>s.r)),est=ss.filter(s=>loaded(g.unit)&&s.w>0&&s.r<=12).map(s=>s.w*(1+s.r/30));
 map.get(key).items.push({date:w.date,workoutId:w.id,sets:ss,maxW,maxR,atMax,volume:loaded(g.unit)?ss.reduce((n,s)=>n+s.w*s.r,0):null,est:est.length?Math.max(...est):null});}}
 return [...map.values()];}
function compare(first,last,unit){
 if(!first||!last||first===last)return null;
 if(loaded(unit)){
 // Compare the best reps at the highest load shared by both sessions. Otherwise use comparable estimates only for 1–12 reps.
 const common=[...new Set(first.sets.map(s=>s.w))].filter(w=>w>0&&last.sets.some(s=>s.w===w)).sort((a,b)=>b-a);
 if(common.length){const w=common[0],a=Math.max(...first.sets.filter(s=>s.w===w).map(s=>s.r)),b=Math.max(...last.sets.filter(s=>s.w===w).map(s=>s.r));return {kind:'sameLoad',load:w,from:a,to:b,delta:b-a,pct:round((b/a-1)*100)};}
 if(first.est>0&&last.est>0)return {kind:'estimate',from:round(first.est),to:round(last.est),delta:round(last.est-first.est),pct:round((last.est/first.est-1)*100)};
 return null;
 }
 if(unit==='giây'||unit==='lần')return {kind:unit,from:first.maxR,to:last.maxR,delta:last.maxR-first.maxR,pct:round((last.maxR/first.maxR-1)*100)};
 return null;
}
function records(entries,from,today){const out=[];
 for(const e of entries){let bestWeight=null,bestRep=null,bestEst=null;const at=new Map();
 for(const item of e.items){if(item.date>today)break;const hits=[];
 if(loaded(e.unit)&&item.maxW>0){if(bestWeight!==null&&item.maxW>bestWeight)hits.push('Tạ cao nhất '+item.maxW+' '+e.unit);
 for(const s of item.sets){if(s.w<=0)continue;const prev=at.get(s.w);if(prev!==undefined&&s.r>prev){hits.push(s.w+' '+e.unit+' × '+s.r+' reps');}}
 if(item.est!==null&&bestEst!==null&&item.est>bestEst+0.05)hits.push('1RM ước tính '+round(item.est)+' '+e.unit);
 bestWeight=Math.max(bestWeight??0,item.maxW);if(item.est!==null)bestEst=Math.max(bestEst??0,item.est);
 for(const s of item.sets)if(s.w>0)at.set(s.w,Math.max(at.get(s.w)??0,s.r));
 }else if(e.unit==='giây'||e.unit==='lần'){if(bestRep!==null&&item.maxR>bestRep)hits.push(item.maxR+' '+e.unit);bestRep=Math.max(bestRep??0,item.maxR);}
 if(hits.length&&(!from||item.date>=from))out.push({key:e.key,name:e.name,date:item.date,workoutId:item.workoutId,description:[...new Set(hits)].join(' · ')});
 }}return out.sort((a,b)=>b.date.localeCompare(a.date));}
function metricPoints(e,metric){if(!e)return [];return e.items.map(i=>({date:i.date,y:metric==='weight'?i.maxW:metric==='volume'?i.volume:metric==='est1rm'?i.est:i.maxR})).filter(p=>p.y!==null&&Number.isFinite(p.y)).map(p=>({...p,y:round(p.y)}));}
function weight(input,today,p){const a=arr(input).filter(x=>day(x?.date)&&x.date<=today&&positive(x.kg)).slice().sort((a,b)=>a.date.localeCompare(b.date));const selected=range(a,today,p),first=selected[0],last=selected.at(-1),delta=first&&last&&first.date!==last.date?round(Number(last.kg)-Number(first.kg),2):null;
 const daily=new Map();for(const x of a){if(!daily.has(x.date))daily.set(x.date,[]);daily.get(x.date).push(Number(x.kg));}
 const days=[...daily].map(([date,v])=>({date,kg:v.reduce((s,n)=>s+n,0)/v.length}));
 const trend=[];let left=0,sum=0;const start=p==='all'?null:shift(today,1-p);for(let i=0;i<days.length;i++){const x=days[i];sum+=x.kg;while(days[left].date<shift(x.date,-6)){sum-=days[left].kg;left++;}if(!start||x.date>=start)trend.push({date:x.date,y:round(sum/(i-left+1),2)});}
 return {last:last?Number(last.kg):null,lastDate:last?.date??null,delta,rate:delta!==null&&numDay(last.date)-numDay(first.date)>=14?round(delta*7/(numDay(last.date)-numDay(first.date)),2):null,trend,count:selected.length};}
function muscle(rows,plans,lib,cfg,groupOf,countOf,today,groups){const actual=Object.fromEntries(groups.map(g=>[g,0])),target={...actual};
 for(const w of range(rows,today,7))for(const e of arr(w.exercises)){const g=groupOf(e);actual[g]=(actual[g]||0)+sets(e).length;}
 for(const p of Object.values(plans))for(const id of p.ids){const g=groupOf({id});target[g]=(target[g]||0)+countOf(id,p.ids,lib,cfg);}
 return {actual,target};}
function insights(entries,lib,cfg,cons){const out=[];
 for(const e of entries){const recent=e.items.slice(-4),last=recent.at(-1);if(!last||!loaded(e.unit)||last.maxW<=0)continue;
 const p=lib[e.id],hi=Number(String(last.targetReps||'').split(/[-–]/).at(-1));
 // The latest recorded workout must contain the planned working-set count; a partial session cannot suggest an increase.
 if(p&&Number.isFinite(hi)&&hi>0&&last.targetWorking>0&&last.sets.length>=last.targetWorking&&last.sets.every(s=>s.w===last.maxW&&s.r>=hi)&&(!cfg.enabled||cfg.phase!==1))out.push({kind:'up',name:e.name,text:'Đạt reps mục tiêu ở đủ working set; cân nhắc nấc tạ nhỏ nhất nếu kỹ thuật và RIR thực tế cho phép.'});
 if(recent.length>=3){const tail=recent.slice(-3),load=tail[0].maxW;if(load>0&&tail.every(x=>x.maxW===load)){
 const v=tail.map(x=>x.atMax);if(v[0]>v[1]&&v[1]>v[2])out.push({kind:'watch',name:e.name,text:'Reps cao nhất giảm qua 3 lần ghi cùng mức tạ. Theo dõi kỹ thuật và hồi phục; chưa đủ để kết luận quá tải.'});}}
 if(recent.length===4&&recent.every(x=>x.maxW===recent[0].maxW&&x.atMax===recent[0].atMax))out.push({kind:'hold',name:e.name,text:'4 lần ghi có cùng tạ và reps cao nhất. Có thể đang duy trì; xem chi tiết các set trước khi thay đổi.'});
 }
 if(cons.count>=cons.goal)out.unshift({kind:'up',name:'Tập đều',text:'Đã đạt mục tiêu '+cons.goal+' buổi trong tuần lịch hiện tại. Vẫn giữ ngày hồi phục.'});
 return out.slice(0,6);}
function build(state,opt){const today=day(opt.now||new Date());if(!today)throw Error('Invalid date');const p=periods.includes(opt.period)?opt.period:30,rows=workouts(state?.workouts,today),selected=range(rows,today,p),from=p==='all'?null:shift(today,1-p),previous=p==='all'?null:summary(range(rows,shift(today,-p),p));
 const entries=series(rows,opt.lib),relevant=entries.map(e=>({...e,items:e.items.filter(i=>!from||i.date>=from)})),cons=consistency(rows,today),mainIds=[...new Set(Object.values(opt.plans).flatMap(x=>x.ids))];
 const exercises=relevant.filter(e=>e.items.length).map(e=>({...e,comparison:compare(e.items[0],e.items.at(-1),e.unit)}));const order=id=>mainIds.includes(id)?mainIds.indexOf(id):1000;
 exercises.sort((a,b)=>order(a.id)-order(b.id)||a.name.localeCompare(b.name));const prs=records(entries,from,today);
 // No target-set inference from the catalog for past workouts. Use only a recorded snapshot's targetWorking.
 const byWorkout=new Map(rows.map(w=>[w.id,w]));const insightEntries=entries.map(e=>({...e,items:e.items.slice(-4).map(i=>{const w=byWorkout.get(i.workoutId);const exs=arr(w?.exercises).filter(x=>x.id===e.id&&unitOf(x,opt.lib)===e.unit);return {...i,targetWorking:exs.length===1&&positive(exs[0].targetWorking)?Number(exs[0].targetWorking):null,targetReps:exs.length===1?exs[0].reps:null};})}));
 return {period:p,today,from,summary:summary(selected),previous,consistency:cons,activity:activity(rows,today,p),muscle:muscle(rows,opt.plans,opt.lib,opt.cfg,opt.groupOf,opt.countOf,today,opt.groups),exercises,mainIds,prs,weight:weight(state?.weights,today,p),insights:insights(insightEntries,opt.lib,opt.cfg,cons),milestones:[10,25,50,100,200].map(n=>({n,done:rows.length>=n})),lifetime:rows.length};}
return Object.freeze({day,shift,sets,workouts,summary,consistency,series,compare,records,metricPoints,weight,build});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=GymAnalytics;
