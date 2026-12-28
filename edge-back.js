/* Edge gesture for app-local back, never browser history or a workout mutation. */
const EdgeBackPolicy=(()=>{
 const gesture={
  start:(x,y,fingers,blocked)=>Number.isFinite(x)&&Number.isFinite(y)&&x>=0&&x<=24&&fingers===1&&!blocked,
  move:(dx,dy)=>dx<-10||(Math.abs(dy)>12&&Math.abs(dy)>dx*.8)?'cancel':dx>=12&&dx>Math.abs(dy)*1.5?'horizontal':'pending',
  commit:(dx,dy,width)=>dx>=Math.max(72,Math.min(110,width*.22))&&dx>Math.abs(dy)*1.5
 };
 const backTarget=s=>s.busy?null:s.modal?'modal':s.popover?'popover':s.detail&&s.tab==='progress'?'detail':s.historyDetail&&s.tab==='history'?'history-detail':s.settings&&s.tab==='menu'?'settings':s.workout&&s.tab==='home'?'workout':null;
 return Object.freeze({gesture,backTarget});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=EdgeBackPolicy;
if(typeof window!=='undefined'&&typeof document!=='undefined')(()=>{
 'use strict';
 const root=document.getElementById('app'),modalEl=document.getElementById('modal');
 if(!root||!modalEl)return;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const selector='input,textarea,select,button,a,summary,video,canvas,[contenteditable="true"],[data-no-edge-back]';
 const openPopover=()=>document.querySelector('.carbon-popover-toggle[aria-expanded=true]');
 const openHistory=()=>root.querySelector('.history-item[open]');
 function current(){
  if(!S)return null;
  return EdgeBackPolicy.backTarget({busy:ui.mutationBusy||ui.finishing||ui.importing||ui.recoveryOnly,modal:!modalEl.hidden,popover:!!openPopover(),detail:!!root.querySelector('[data-an-back]'),historyDetail:!!openHistory(),settings:ui.menuSettings,workout:!!S.draft&&ui.working,tab:ui.tab});
 }
 function navigate(target){
  if(current()!==target)return;
  if(target==='modal'){modalEl.querySelector('[data-action=close-modal]')?.click();return}
  if(target==='popover'){openPopover()?.click();return}
  if(target==='detail'){root.querySelector('[data-an-back]')?.click();return}
  if(target==='history-detail'){const item=openHistory();if(item)item.open=false;return}
  if(target==='settings'){root.querySelector('[data-action=v11-settings-back]')?.click();return}
  if(target==='workout'){flushInput();ui.working=false;render();scrollTo(0,0)}
 }
 let active=null;
 const point=(list,id)=>Array.from(list).find(t=>t.identifier===id);
 function reset(){
  if(active?.surface){active.surface.style.removeProperty('--edge-offset');active.surface.removeAttribute('data-edge-dragging')}
  active=null;
 }
 document.addEventListener('touchstart',e=>{
  reset();const target=current(),touch=e.touches[0];
  const blocked=!!e.target.closest?.(selector)||!!document.activeElement?.matches?.('input,textarea,select,[contenteditable="true"]');
  if(!target||!touch||!EdgeBackPolicy.gesture.start(touch.clientX,touch.clientY,e.touches.length,blocked))return;
  active={target,id:touch.identifier,x:touch.clientX,y:touch.clientY,drag:false,surface:target==='modal'?document.getElementById('modal-body'):root};
 },{passive:true,capture:true});
 document.addEventListener('touchmove',e=>{
  if(!active)return;
  const touch=point(e.touches,active.id);if(e.touches.length!==1||!touch||current()!==active.target){reset();return}
  const dx=touch.clientX-active.x,dy=touch.clientY-active.y,intent=EdgeBackPolicy.gesture.move(dx,dy);
  if(intent==='cancel'){reset();return}
  if(intent==='horizontal')active.drag=true;
  if(!active.drag)return;
  if(e.cancelable)e.preventDefault();
  if(!reduce.matches&&active.surface){active.surface.setAttribute('data-edge-dragging','');active.surface.style.setProperty('--edge-offset',Math.min(Math.max(0,dx)*.45,100)+'px')}
 },{passive:false,capture:true});
 document.addEventListener('touchend',e=>{
  if(!active)return;
  const touch=point(e.changedTouches,active.id),target=active.target;
  const commit=active.drag&&!!touch&&EdgeBackPolicy.gesture.commit(touch.clientX-active.x,touch.clientY-active.y,innerWidth);
  if(active.drag&&e.cancelable)e.preventDefault();
  reset();if(commit)navigate(target);
 },{passive:false,capture:true});
 document.addEventListener('touchcancel',reset,{passive:true,capture:true});
 document.addEventListener('visibilitychange',reset);
 window.addEventListener('resize',reset);
})();
