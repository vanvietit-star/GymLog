/* Gym Log v11.2: pure training rules; no storage or DOM side effects. */
const Training=(()=>{
const isWorking=s=>s?.kind!=='warmup';
const working=ex=>(ex?.sets||[]).filter(isWorking);
const done=ex=>working(ex).filter(s=>s.d);
const config=s=>{const x=s?.settings?.training;if(!x||typeof x.enabled!=='boolean')return {enabled:!(s?.workouts?.length||s?.draft),phase:1,level:12};const phase=[1,2,3].includes(x.phase)?x.phase:1;return {enabled:x.enabled,phase,level:phase===1?12:phase===3?15:Math.max(12,Math.min(15,Number.isInteger(x.level)?x.level:12))};};
const count=(id,ids,lib,c)=>{const normal=lib[id]?.sets||2;if(!c.enabled||c.phase===3)return normal;if(normal<=2)return normal;if(c.phase===1)return 2;const i=ids.filter(k=>(lib[k]?.sets||2)>2).indexOf(id);return i>=0&&i<c.level-12?normal:2;};
const rest=id=>id==='rdl'?180:id==='db-shoulder'?120:['plank','dead-bug'].includes(id)?60:['chest-machine','lat-pulldown','leg-press','incline-db','chest-row','goblet-squat','smith-squat','machine-shoulder','cable-row','split-squat','hip-thrust'].includes(id)?150:90;
const qualifies=(w,c)=>{const x=w?.trainingSnapshot;if(!x||!x.enabled||x.phase!==c.phase||x.level!==c.level||!['A','B','C'].includes(w.planId)||!Array.isArray(w.exercises)||w.exercises.length!==6)return false;return w.exercises.every(e=>done(e).length>=Math.max(2,Number(e.targetWorking)||2))&&w.exercises.reduce((a,e)=>a+done(e).length,0)>=(x.target||c.level)};
const eligible=(s,c)=>c.enabled&&c.phase!==3&&new Set((s.workouts||[]).filter(w=>qualifies(w,c)).map(w=>w.id)).size>=(c.phase===1?6:2);
const advance=c=>c.phase===1?{enabled:true,phase:2,level:13}:c.phase===2&&c.level<15?{enabled:true,phase:2,level:c.level+1}:{enabled:true,phase:3,level:15};
const rir=c=>!c.enabled?'1–3 (ưu tiên 2–3)':c.phase===1?'3–4':c.phase===3?'1–3 (ưu tiên 2–3)':'2–3 (không cần đến kiệt sức)';
const localDate=t=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const recovery=(workouts,now=Date.now())=>{const times=(workouts||[]).filter(w=>/^\d{4}-\d{2}-\d{2}$/.test(w.date||'')).map(w=>{const end=Number(w.endedAt),start=Number(w.startedAt);return Number.isFinite(end)&&end>=start&&start>0&&localDate(start)===w.date?end:Date.parse(w.date+'T12:00:00')}).filter(Number.isFinite);const last=times.length?Math.max(...times):0;const next=last?last+48*3600000:now;return {next,ready:next<=now};};
return {isWorking,working,done,config,count,rest,qualifies,eligible,advance,rir,recovery};
})();
