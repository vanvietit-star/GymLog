/* Gym Log 11.3 — presentation only. Preferences are device-local. */
const SakugaPolicy=(()=>{
 const levels=['off','light','balanced','overdrive'];
 const mode=v=>levels.includes(v)?v:'balanced';
 const enabled=(v,reduced,hidden)=>mode(v)!=='off'&&!reduced&&!hidden;
 const complete=sets=>{const work=(sets||[]).filter(s=>s.kind!=='warmup');return work.length>0&&work.every(s=>s.d)};
 const expired=(previous,current,now)=>previous>0&&current===0&&previous<=now;
 const summary=w=>{const sets=(w.exercises||[]).flatMap(e=>e.sets||[]).filter(s=>s.d&&s.kind!=='warmup');return {sets:sets.length,volume:sets.reduce((n,s)=>n+(Number(s.w)||0)*(Number(s.r)||0),0),minutes:Number(w.duration)||0}};
 // Exact non-looping sequences from the supplied 64×64 sprite manifest.
 const spriteMotion=name=>{
  const sequence=name==='exercise-clear'?[[0,200],[1,250],[0,120],[2,780],[0,600]]:name==='workout-clear'?[[0,250],[1,440],[2,1550]]:null;
  if(!sequence)return null;
  const duration=sequence.reduce((n,[,ms])=>n+ms,0);let elapsed=0;
  const frame=(index,offset)=>({backgroundPosition:(index*50)+'% 0%',offset,easing:'steps(1, end)'});
  const frames=sequence.map(([index,ms])=>{const f=frame(index,elapsed/duration);elapsed+=ms;return f});
  frames.push(frame(sequence.at(-1)[0],1));return {duration,frames};
 };
 return Object.freeze({mode,enabled,complete,expired,summary,spriteMotion});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=SakugaPolicy;
if(typeof window!=='undefined'&&typeof document!=='undefined')(()=>{
 'use strict';
 const root=document.getElementById('app'),dock=document.getElementById('rest-dock'),modalEl=document.getElementById('modal');
 if(!root||!dock||!modalEl)return;
 const key='gymlog-sakuga-level-v1',reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const read=()=>{try{return SakugaPolicy.mode(localStorage.getItem(key))}catch(_){return 'balanced'}};
 let level=read(),page='',previousDeadline=0,maxRemaining=0,wasVisible=false,suppressTimer=0;
 const running=new Set(),overlays=new Set(),cleanupTimers=new Map();
 const enabled=()=>SakugaPolicy.enabled(level,reduce.matches,document.hidden);
 const legacyAllowed=()=>enabled()&&['balanced','overdrive'].includes(level);
 const heavy=()=>level==='overdrive';
 function clear(){
  for(const a of running)a.cancel();running.clear();
  for(const el of overlays)el.remove();overlays.clear();
  for(const t of cleanupTimers.values())clearTimeout(t);cleanupTimers.clear();
  window.GymMotion?.clear?.();
  document.querySelectorAll('.v111-impact').forEach(el=>el.remove());
 }
 function apply(){document.body.dataset.sakuga=level;if(!enabled())clear()}
 function setLevel(v){level=SakugaPolicy.mode(v);clear();let stored=true;try{localStorage.setItem(key,level)}catch(_){stored=false}apply();return stored}
 function anim(el,frames,duration=240,easing='cubic-bezier(.2,.8,.2,1)'){
  if(!enabled()||!el?.isConnected||typeof el.animate!=='function')return;
  try{while(running.size>=16){const oldest=running.values().next().value;running.delete(oldest);oldest.cancel()}
   const a=el.animate(frames,{duration,easing,fill:'none'});running.add(a);a.onfinish=a.oncancel=()=>running.delete(a);
  }catch(_){}
 }
 function playSprite(el,name){const motion=SakugaPolicy.spriteMotion(name);if(motion)anim(el,motion.frames,motion.duration,'linear')}
 function remove(el){clearTimeout(cleanupTimers.get(el));cleanupTimers.delete(el);overlays.delete(el);el.remove()}
 function overlay(cls,ms){
  if(!enabled()||!modalEl.hidden)return null;
  while(overlays.size>=2)remove(overlays.values().next().value);
  const el=document.createElement('div');el.className='sakuga-overlay '+cls;el.setAttribute('aria-hidden','true');document.body.append(el);overlays.add(el);
  cleanupTimers.set(el,setTimeout(()=>remove(el),ms));return el;
 }
 function burst(el,strong=false){
  if(!enabled()||level==='light'||!el?.isConnected||!modalEl.hidden||document.body.dataset.v11Mode==='shooting')return;
  const r=el.getBoundingClientRect();if(!r.width||!r.height||r.bottom<0||r.top>innerHeight)return;
  const x=Math.max(16,Math.min(innerWidth-16,r.left+r.width/2)),y=Math.max(20,Math.min(innerHeight-24,r.top+r.height/2));
  const fx=overlay('sakuga-burst',800);if(!fx)return;
  fx.style.setProperty('--x',x+'px');fx.style.setProperty('--y',y+'px');
  const ring=document.createElement('i');ring.className='sakuga-shock';fx.append(ring);
  const n=heavy()&&strong?24:12;
  for(let i=0;i<n;i++){const p=document.createElement('i');p.className='sakuga-shard';const a=i/n*Math.PI*2,d=(strong?106:68)+(i%4)*19;p.style.setProperty('--dx',Math.round(Math.cos(a)*d)+'px');p.style.setProperty('--dy',Math.round(Math.sin(a)*d)+'px');p.style.setProperty('--spin',(i*57)+'deg');fx.append(p)}
  if(heavy()&&strong){const rays=document.createElement('i');rays.className='sakuga-rays';fx.append(rays)}
  anim(el,[{transform:'translate3d(0,0,0)'},{transform:heavy()?'translate3d(-4px,2px,0) scale(.98)':'scale(.99)',offset:.18},{transform:heavy()?'translate3d(4px,-1px,0) scale(1.015)':'scale(1.015)',offset:.39},{transform:'translate3d(0,0,0) scale(1)'}],heavy()?390:250);
 }
 function entrance(){
  const target=root.querySelector('.m-head,.v11-head');
  anim(target,[{opacity:.55,transform:level==='light'?'translateY(3px)':'translate3d(-18px,7px,0) skewX(-4deg)'},{opacity:1,transform:'none'}],level==='light'?150:310);
  if(level==='light')return;
  const list=root.querySelectorAll('.v11-door,.training-hud,.focus-ex:not([hidden]),.v11-stat,.analysis-panel,.card,.weight-hero');
  [...list].slice(0,4).forEach((el,i)=>anim(el,[{opacity:.78,transform:'translate3d(0,'+(7+i*2)+'px,0)'},{opacity:1,transform:'none'}],220+i*35));
  if(document.body.dataset.v11Mode==='shooting'){overlay('sakuga-scan',420)}
  const line=root.querySelector('.chart polyline');
  if(line&&typeof line.getTotalLength==='function'){try{const len=line.getTotalLength();if(len>0)anim(line,[{strokeDasharray:len+' '+len,strokeDashoffset:len},{strokeDasharray:len+' '+len,strokeDashoffset:0}],600)}catch(_){}}
 }
 const labels={off:'Off',light:'Light',balanced:'Balanced',overdrive:'Overdrive'};
 const descriptions={off:'Tắt hiệu ứng trang trí.',light:'Chuyển cảnh nhẹ, không hiệu ứng nổ.',balanced:'Chuyển cảnh và hiệu ứng vừa phải.',overdrive:'Hiệu ứng mạnh, sóng xung kích và rung thẻ.'};
 function settings(){
  const host=root.querySelector('.v11-settings');if(!host||host.querySelector('.sakuga-settings'))return;
  const section=document.createElement('section');section.className='sakuga-settings';
  section.innerHTML='<h3>VIETNE EFFECTS / '+APP_VERSION+'</h3><div class="sakuga-levels" role="group" aria-label="Mức hiệu ứng">'+Object.keys(labels).map(v=>'<button type="button" class="btn-small btn-ghost" data-sakuga-level="'+v+'" aria-pressed="'+(v===level)+'">'+labels[v]+'</button>').join('')+'</div><p class="tiny sakuga-description"></p><p class="tiny">Cài đặt hiệu ứng lưu riêng trên thiết bị. Tôn trọng Reduce Motion của iOS.</p>';
  host.append(section);refreshSettings(section);
 }
 function refreshSettings(section){
  section.querySelectorAll('[data-sakuga-level]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.sakugaLevel===level)));
  section.querySelector('.sakuga-description').textContent=descriptions[level]+(reduce.matches?' iOS đang giảm chuyển động.':'');
 }
 function victory(w){
  if(!w||ui.tab!=='history')return;
  const v=SakugaPolicy.summary(w),el=document.createElement('section');el.className='sakuga-victory';el.setAttribute('aria-label','Tóm tắt buổi tập đã lưu');
  el.innerHTML='<div class="sakuga-victory-top"><span>WORKOUT COMPLETE</span><button type="button" class="btn-small btn-ghost" data-sakuga-dismiss aria-label="Đóng tóm tắt">✕</button></div><div class="sakuga-victory-main"><div><h2>HOÀN THÀNH</h2><p>'+ehtml(w.planName||'Buổi tập')+' · Đã lưu</p></div><span class="sakuga-workout-sprite" aria-hidden="true"></span></div><div class="sakuga-victory-grid"><div><strong>'+fmt(v.minutes)+'</strong><small>PHÚT</small></div><div><strong>'+fmt(v.sets)+'</strong><small>WORKING SET</small></div><div><strong>'+fmt(v.volume)+'</strong><small>KG × REP</small></div></div>';
  root.querySelector('.sakuga-victory')?.remove();const header=root.querySelector('.m-head');if(header)header.after(el);else root.prepend(el);
  anim(el,[{opacity:.5,transform:'translateY(12px) scale(.96)'},{opacity:1,transform:'none'}],420);
  playSprite(el.querySelector('.sakuga-workout-sprite'),'workout-clear');
  [...el.querySelectorAll('.sakuga-victory-grid>div')].forEach((x,i)=>anim(x,[{opacity:.4,transform:'translateY(12px)'},{opacity:1,transform:'none'}],320+i*70));
  burst(el,true);
 }
 const oldRender=render;
 render=function(){const result=oldRender.apply(this,arguments);try{if(!S)return result;apply();settings();const next=ui.tab+':'+(ui.tab==='menu'?(ui.menuSettings?'settings':'doors'):ui.tab==='shoot'?ui.shootPage||'overview':'')+':'+!!ui.working;if(next!==page){clear();page=next;entrance()}}catch(_){}return result};
 const oldDraw=drawTimer;
 drawTimer=function(){
  const result=oldDraw.apply(this,arguments);
  try{
   const current=Number(S?.timerUntil)||0,now=Date.now(),remaining=Math.max(0,Math.ceil((current-now)/1000));
   if(current!==previousDeadline&&current>0)maxRemaining=suppressTimer?Math.max(remaining,maxRemaining):remaining;
   if(!suppressTimer&&wasVisible&&SakugaPolicy.expired(previousDeadline,current,now)&&enabled()&&modalEl.hidden){
    const fx=overlay('sakuga-rest-ready',900);if(fx){fx.innerHTML='<span>HẾT THỜI GIAN NGHỈ</span>'}
   }
   previousDeadline=current;wasVisible=!dock.hidden;if(!current)maxRemaining=0;
   if(!dock.hidden&&remaining>0){
    const target=dock.firstElementChild?.querySelector('div');
    if(target){let ring=target.querySelector('.sakuga-ring');if(!ring){ring=document.createElement('span');ring.className='sakuga-ring';ring.setAttribute('aria-hidden','true');target.classList.add('sakuga-timer-line');target.prepend(ring)}ring.style.setProperty('--remaining',Math.min(100,remaining/Math.max(1,maxRemaining)*100)+'%')}
   }
  }catch(_){}return result;
 };
 const oldAct=act;
 act=async function(button){
  const action=button.dataset.action,i=Number(button.dataset.i),j=Number(button.dataset.j);
  let before=null,draftId=null,manual=false;
  try{const ex=S?.draft?.exercises?.[i];before=ex?{done:!!ex.sets?.[j]?.d,working:ex.sets?.[j]?.kind!=='warmup',complete:SakugaPolicy.complete(ex.sets)}:null;draftId=S?.draft?.id;manual=['timer-minus','timer-plus','timer-stop','confirm-finish-workout','resume-finished-workout','cancel-workout','apply-import'].includes(action);if(manual)suppressTimer++}catch(_){}
  let result;try{result=await oldAct.apply(this,arguments)}finally{if(manual)suppressTimer=Math.max(0,suppressTimer-1)}
  try{
   if(ui.failure)return result;
   if(action==='toggle-set'&&before?.working&&!before.done&&!before.complete){
    const ex=S?.draft?.exercises?.[i];const card=root.querySelector('[data-exercise-index="'+i+'"]');if(ex?.sets?.[j]?.d&&SakugaPolicy.complete(ex.sets)){
     burst(card,true);
     const tag=card?.querySelector('.exercise-tag');anim(tag,[{transform:'scale(.94)'},{transform:'scale(1.04)',offset:.4},{transform:'none'}],300);
     // Celebrate only the actual persisted transition, not reloads or ordinary re-renders.
     if(card&&!card.hidden&&!root.querySelector('[data-ui=all][aria-pressed=true]')){
      const sprite=card.querySelector('.pixel-scene[data-pixel-complete=true]');
      playSprite(sprite,'exercise-clear');
     }

    }else if(ex?.sets?.[j]?.d&&heavy()&&modalEl.hidden){anim(card,[{transform:'translateX(0)'},{transform:'translateX(-2px)',offset:.22},{transform:'translateX(2px)',offset:.48},{transform:'none'}],210)}
   }else if(action==='confirm-finish-workout'&&draftId&&!S.draft){const w=S.workouts.find(x=>x.id===draftId);if(w)victory(w)}
  }catch(_){}return result;
 };
 root.addEventListener('click',e=>{
  const button=e.target.closest?.('[data-sakuga-level],[data-sakuga-dismiss]');if(!button)return;
  if(button.hasAttribute('data-sakuga-dismiss')){button.closest('.sakuga-victory')?.remove();return}
  const saved=setLevel(button.dataset.sakugaLevel);const section=button.closest('.sakuga-settings');refreshSettings(section);
  if(!saved)section.querySelector('.sakuga-description').textContent+=' Không lưu được tùy chọn; chỉ áp dụng phiên này.';
  if(enabled())anim(button,[{transform:'scale(.94)'},{transform:'scale(1.03)',offset:.5},{transform:'none'}],260);
 });
 document.addEventListener('pointerdown',e=>{
  const b=e.target.closest?.('button');if(!b||b.disabled||!enabled()||!modalEl.hidden||b.matches('[data-sakuga-level],[data-sakuga-dismiss]'))return;
  if(legacyAllowed()&&b.matches('[data-action=start-workout],[data-action=finish-workout],[data-action=toggle-set]'))return;
  anim(b,[{transform:'scale(1)'},{transform:'scale(.96)',offset:.35},{transform:'none'}],150);
 },{passive:true});
 new MutationObserver(()=>{if(!modalEl.hidden){clear();anim(document.getElementById('modal-body'),[{opacity:.65,transform:'translateY(12px)'},{opacity:1,transform:'none'}],250)}}).observe(modalEl,{attributes:true,attributeFilter:['hidden']});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){clear();wasVisible=false}else{previousDeadline=Number(S?.timerUntil)||0;wasVisible=false}});
 const onReduce=()=>{if(reduce.matches)clear();const section=root.querySelector('.sakuga-settings');if(section)refreshSettings(section)};
 if(reduce.addEventListener)reduce.addEventListener('change',onReduce);else reduce.addListener?.(onReduce);
 window.Sakuga=Object.freeze({level:()=>level,enabled,legacyAllowed,clear});
 apply();if(typeof S!=='undefined'&&S){settings();page=ui.tab+':'+(ui.tab==='menu'?(ui.menuSettings?'settings':'doors'):ui.tab==='shoot'?ui.shootPage||'overview':'')+':'+!!ui.working}
})();