/* VIETNE analytics: pure read-only functions; no DOM, storage or network. */
const GymAnalytics=(()=>{
'use strict';
const DAY=86400000, periods=[7,30,90,'all'];
// Same decimal syntax as Smart Input; normalize only the values read by analytics.
function number(raw){if(typeof raw==='number')return Number.isFinite(raw)?raw:NaN;const s=typeof raw==='string'?raw.trim():'';return /^\d+(?:[.,]\d+)?$/.test(s)?Number(s.replace(',','.')):NaN;}
const positive=x=>Number.isFinite(number(x))&&number(x)>0;
function day(value){if(value instanceof Date){if(!Number.isFinite(value.getTime()))return null;return value.getFullYear()+'-'+String(value.getMonth()+1).padStart(2,'0')+'-'+String(value.getDate()).padStart(2,'0');}
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;
 const n=Date.parse(value+'T00:00:00Z');return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===value?value:null;}
const numDay=d=>Date.parse(d+'T00:00:00Z')/DAY;
const shift=(d,n)=>new Date((numDay(d)+n)*DAY).toISOString().slice(0,10);
const monday=d=>shift(d,-((new Date(d+'T00:00:00Z').getUTCDay()+6)%7));
const finite=x=>Number.isFinite(number(x))&&number(x)>=0;
const arr=x=>Array.isArray(x)?x:[];
const load=(s,ex)=>((s.w==null||s.w==='')&&['giây','lần'].includes(ex?.unit))?0:number(s.w);
// Legacy migration/import can retain completed zero-rep sets; do not count them as performance.
const sets=ex=>arr(ex?.sets).filter(s=>s?.d===true&&s.kind!=='warmup'&&positive(s.r)&&finite(load(s,ex)));
function workouts(input,today){return arr(input).filter(w=>w&&day(w.date)&&w.date<=today&&arr(w.exercises).some(e=>sets(e).length)).slice().sort((a,b)=>a.date.localeCompare(b.date)||((Number(a.startedAt)||0)-(Number(b.startedAt)||0)));}
function range(rows,today,p){const from=p==='all'?null:shift(today,1-p);return rows.filter(w=>w.date<=today&&(!from||w.date>=from));}
const round=(x,n=1)=>Number(x.toFixed(n));
function summary(rows){const minutes=rows.reduce((n,w)=>n+(positive(w.duration)?number(w.duration):0),0),known=rows.filter(w=>positive(w.duration)).length;return {sessions:rows.length,sets:rows.reduce((n,w)=>n+arr(w.exercises).reduce((t,e)=>t+sets(e).length,0),0),minutes,known,avg:known?round(minutes/known,0):null};}
function consistency(rows,today,goal=3){const counts=new Map();for(const w of rows){const key=monday(w.date);if(!counts.has(key))counts.set(key,new Set());counts.get(key).add(w.date);}
 const current=monday(today),count=counts.get(current)?.size||0;let streak=count>=goal?1:0,cursor=shift(current,-7);while((counts.get(cursor)?.size||0)>=goal){streak++;cursor=shift(cursor,-7);}
 return {count,goal,streak};}
function activity(rows,today,p){const n=p==='all'?90:p,counts=new Map();for(const w of rows)counts.set(w.date,(counts.get(w.date)||0)+1);return Array.from({length:n},(_,i)=>{const date=shift(today,i+1-n);return {date,count:counts.get(date)||0};});}
function unitOf(e,lib){const saved=typeof e.unit==='string'&&e.unit.trim();return saved||lib[e.id]?.unit||'unknown';}
const loaded=u=>u==='kg'||u==='kg mỗi tay';
function series(rows,lib){const map=new Map();
 for(const w of rows){const grouped=new Map();
 for(const e of arr(w.exercises)){const ss=sets(e);if(!ss.length)continue;
 const id=typeof e.id==='string'&&e.id?e.id:'unknown:'+String(e.name||'Bài cũ'),unit=unitOf(e,lib),key=JSON.stringify([id,unit]);if(!grouped.has(key))grouped.set(key,{id,unit,name:lib[id]?.name||String(e.name||'Bài cũ'),sets:[]});grouped.get(key).sets.push(...ss.map(s=>({w:load(s,e),r:number(s.r)})));}
 for(const [key,g] of grouped){if(!map.has(key))map.set(key,{key,id:g.id,unit:g.unit,name:g.name,items:[]});
 const ss=g.sets,maxW=Math.max(...ss.map(s=>s.w)),maxR=Math.max(...ss.map(s=>s.r));
 const atMax=Math.max(...ss.filter(s=>s.w===maxW).map(s=>s.r)),est=ss.filter(s=>loaded(g.unit)&&s.w>0&&s.r<=12).map(s=>s.w*(1+s.r/30));
 map.get(key).items.push({date:w.date,workoutId:w.id,sets:ss,maxW,maxR,atMax,volume:loaded(g.unit)?ss.reduce((n,s)=>n+s.w*s.r,0):null,est:est.length?Math.max(...est):null});}}
 return [...map.values()];}
function compare(first,last,unit){
 if(!first||!last||first===last)return null;
 if(loaded(unit)){
 // Compare reps only when the highest loads agree; a shared back-off set is not the top set.
 const aW=first.maxW??Math.max(...first.sets.map(s=>s.w)),bW=last.maxW??Math.max(...last.sets.map(s=>s.w));
 if(!Number.isFinite(aW)||!Number.isFinite(bW))return null;
 const a=first.atMax??Math.max(...first.sets.filter(s=>s.w===aW).map(s=>s.r)),b=last.atMax??Math.max(...last.sets.filter(s=>s.w===bW).map(s=>s.r));
 if(aW===bW&&a>0&&b>0)return {kind:'sameLoad',load:aW,from:a,to:b,delta:b-a,pct:round((b/a-1)*100)};
 if(first.est>0&&last.est>0)return {kind:'estimate',from:round(first.est),to:round(last.est),delta:round(last.est-first.est),pct:round((last.est/first.est-1)*100)};
 return {kind:'maxLoad',from:aW,to:bW,fromReps:a,toReps:b,delta:round(bW-aW,2),pct:aW>0?round((bW/aW-1)*100):null};
 }
 if(unit==='giây'||unit==='lần')return {kind:unit,from:first.maxR,to:last.maxR,delta:last.maxR-first.maxR,pct:round((last.maxR/first.maxR-1)*100)};
 return null;
}
const format=new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2});
function records(entries,from,today){const out=[];
 for(const e of entries){let bestWeight=null,bestRep=null,bestEst=null;const at=new Map();
 for(const item of e.items){if(item.date>today)break;const hits=[];
 if(loaded(e.unit)&&item.maxW>0){const weightPR=bestWeight!==null&&item.maxW>bestWeight;if(weightPR)hits.push('Tạ cao nhất '+format.format(item.maxW)+' '+e.unit);
 for(const s of item.sets){if(s.w<=0)continue;const prev=at.get(s.w);if(prev!==undefined&&s.r>prev){hits.push(format.format(s.w)+' '+e.unit+' × '+format.format(s.r)+' reps');}}
 if(!weightPR&&item.est!==null&&bestEst!==null&&item.est>bestEst+0.05)hits.push('1RM ước tính '+format.format(round(item.est))+' '+e.unit);
 bestWeight=Math.max(bestWeight??0,item.maxW);if(item.est!==null)bestEst=Math.max(bestEst??0,item.est);
 for(const s of item.sets)if(s.w>0)at.set(s.w,Math.max(at.get(s.w)??0,s.r));
 }else if(e.unit==='giây'||e.unit==='lần'){if(bestRep!==null&&item.maxR>bestRep)hits.push(format.format(item.maxR)+' '+e.unit);bestRep=Math.max(bestRep??0,item.maxR);}
 if(hits.length&&(!from||item.date>=from))out.push({key:e.key,name:e.name,date:item.date,workoutId:item.workoutId,description:[...new Set(hits)].join(' · ')});
 }}return out.sort((a,b)=>b.date.localeCompare(a.date));}
function metricPoints(e,metric){if(!e)return [];return e.items.map(i=>({date:i.date,y:metric==='weight'?i.maxW:metric==='volume'?i.volume:metric==='est1rm'?i.est:i.maxR})).filter(p=>p.y!==null&&Number.isFinite(p.y)).map(p=>({...p,y:round(p.y,metric==='weight'?2:1)}));}
function weight(input,today,p){const a=arr(input).filter(x=>day(x?.date)&&x.date<=today&&positive(x.kg)).slice().sort((a,b)=>a.date.localeCompare(b.date));const selected=range(a,today,p),last=selected.at(-1);
 const daily=new Map();for(const x of a){if(!daily.has(x.date))daily.set(x.date,[]);daily.get(x.date).push(number(x.kg));}
 const days=[...daily].map(([date,v])=>({date,kg:v.reduce((s,n)=>s+n,0)/v.length}));
 const trend=[];let left=0,sum=0;const start=p==='all'?null:shift(today,1-p);for(let i=0;i<days.length;i++){const x=days[i];sum+=x.kg;while(days[left].date<shift(x.date,-6)){sum-=days[left].kg;left++;}if(!start||x.date>=start)trend.push({date:x.date,y:round(sum/(i-left+1),2)});}
 const firstPoint=trend[0],lastPoint=trend.at(-1),span=firstPoint&&lastPoint?numDay(lastPoint.date)-numDay(firstPoint.date):0;
 const delta=span>0?round(lastPoint.y-firstPoint.y,2):null;
 return {last:last?number(last.kg):null,lastDate:last?.date??null,delta,rate:delta!==null&&span>=14?round(delta*7/span,2):null,trend,count:selected.length};}
function muscle(rows,plans,lib,cfg,groupOf,countOf,today,groups){const actual=Object.fromEntries(groups.map(g=>[g,0])),target={...actual};
 const recent=range(rows,today,7),planIds=new Set(recent.map(w=>w.planId));
 for(const w of recent)for(const e of arr(w.exercises)){const g=groupOf(e);actual[g]=(actual[g]||0)+sets(e).length;}
 for(const p of Object.values(plans))for(const id of p.ids){const g=groupOf({id});target[g]=(target[g]||0)+countOf(id,p.ids,lib,cfg);}
 return {actual,target,sessions:recent.length,comparable:Object.keys(plans).every(id=>planIds.has(id))};}
function insights(entries,cfg,cons,suggestIncrease,today){const out=[];
 for(const e of entries){const last=e.items.at(-1);if(!last||last.date<shift(today,-28)||!loaded(e.unit)||last.maxW<=0)continue;
 const recent=e.items.filter(i=>i.date>=shift(today,-42)).slice(-4),tail=recent.slice(-3),load=tail[0]?.maxW;
 const watch=tail.length===3&&load>0&&tail.every(x=>x.maxW===load)&&tail[0].atMax>tail[1].atMax&&tail[1].atMax>tail[2].atMax;
 const hold=recent.length===4&&recent.every(x=>x.maxW===recent[0].maxW&&x.atMax===recent[0].atMax);
 const meta={name:e.name,date:last.date};
 if(watch){out.push({...meta,kind:'watch',text:'Reps cao nhất giảm qua 3 lần ghi cùng mức tạ. Theo dõi kỹ thuật và hồi phục; chưa đủ để kết luận quá tải.'});continue;}
 // All numeric increase advice must come from the same Smart Input decision as the workout.
 const advice=(!cfg.enabled||cfg.phase!==1)&&typeof suggestIncrease==='function'?suggestIncrease(e.id,e.unit,last.date):null;
 if(advice)out.push({...meta,kind:'up',text:advice});
 else if(hold)out.push({...meta,kind:'hold',text:'4 lần ghi có cùng tạ và reps cao nhất. Có thể đang duy trì; xem chi tiết các set trước khi thay đổi.'});
 }
 const priority={watch:0,up:1,hold:2};out.sort((a,b)=>priority[a.kind]-priority[b.kind]||b.date.localeCompare(a.date));
 if(cons.count>=cons.goal)out.unshift({kind:'up',name:'Tập đều',text:'Đã đạt mục tiêu '+cons.goal+' ngày tập trong tuần lịch hiện tại. Vẫn giữ ngày hồi phục.'});
 return out.slice(0,6);}
function build(state,opt){const today=day(opt.now||new Date());if(!today)throw Error('Invalid date');const p=periods.includes(opt.period)?opt.period:30,rows=workouts(state?.workouts,today),selected=range(rows,today,p),from=p==='all'?null:shift(today,1-p),previous=p==='all'?null:summary(range(rows,shift(today,-p),p)),previousCovered=p!=='all'&&!!rows.length&&rows[0].date<=shift(today,1-2*p);
 const entries=series(rows,opt.lib),relevant=entries.map(e=>({...e,items:e.items.filter(i=>!from||i.date>=from)})),cons=consistency(rows,today),mainIds=[...new Set(Object.values(opt.plans).flatMap(x=>x.ids))];
 const exercises=relevant.filter(e=>e.items.length).map(e=>({...e,comparison:compare(e.items[0],e.items.at(-1),e.unit)}));const order=id=>mainIds.includes(id)?mainIds.indexOf(id):1000;
 exercises.sort((a,b)=>order(a.id)-order(b.id)||a.name.localeCompare(b.name));const prs=records(entries,from,today);

 return {period:p,today,from,summary:summary(selected),previous,previousCovered,consistency:cons,activity:activity(rows,today,p),muscle:muscle(rows,opt.plans,opt.lib,opt.cfg,opt.groupOf,opt.countOf,today,opt.groups),exercises,mainIds,prs,weight:weight(state?.weights,today,p),insights:insights(entries,opt.cfg,cons,opt.suggestIncrease,today),milestones:[10,25,50,100,200].map(n=>({n,done:rows.length>=n})),lifetime:rows.length};}
return Object.freeze({day,shift,sets,workouts,summary,consistency,series,compare,records,metricPoints,weight,build});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=GymAnalytics;
