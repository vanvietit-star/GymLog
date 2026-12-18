/* Anime Edition P4 — presentation layer only. Existing app.js handlers, data and calculations stay intact. */
(()=>{'use strict';
const root=document.getElementById('app'), nav=document.getElementById('bottom-nav');
const original={render,home:viewHome,workout:viewWorkout,history:viewHistory,progress:viewProgress,shoot:viewShoot,weight:viewWeight};
const parse=html=>{const t=document.createElement('template');t.innerHTML=html;return t.content;};
const icons={home:'<path d="M3 10 12 3l9 7v10h-6v-7H9v7H3z"/>',history:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6h6"/>',progress:'<path d="m3 18 6-6 4 4 8-10M15 6h6v6"/>',shoot:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',weight:'<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M7 10a5 5 0 0 1 10 0M12 10l2-3"/>'};
const svg=(s)=>`<svg viewBox="0 0 24 24" aria-hidden="true">${s}</svg>`;
const title=(n,name,subtitle)=>`<header class="m-head"><div class="m-top"><span>GYM LOG <b>${APP_VERSION}</b></span><span class="m-preview">VIETNE</span></div><div class="m-title"><span class="m-page-no">${n}</span><h1>${ehtml(name)}</h1></div><div class="m-subtitle">${ehtml(subtitle)}</div></header>`;
const heading=(n,name,right='')=>`<div class="m-heading"><span>${n}</span><h2>${ehtml(name)}</h2>${right}</div>`;
const pad=n=>String(n).padStart(2,'0');
// Artwork is deliberately keyed by known catalog IDs, never interpolated from arbitrary input.
const PIXEL_IDS=new Set(["biceps", "cable-row", "chest-machine", "goblet-squat", "incline-db", "lat-pulldown", "lateral-raise", "leg-press", "pec-deck", "rdl", "rear-delt", "triceps"]);
function pixelScene(id){if(!PIXEL_IDS.has(id))return '';return '<span class="pixel-scene" aria-hidden="true" data-pixel="'+id+'" style="--pixel-image:url(./pixel/'+id+'.webp)"></span>';}

const exerciseCount=key=>PLANS[key].ids.reduce((n,id)=>n+plannedCount(id,key),0);
let focus=0,focusId=null,allExercises=false;
const expandedTools=new Set();
function activeIndex(d){if(focusId!==d.id){focusId=d.id;expandedTools.clear();focus=Math.max(0,d.exercises.findIndex(e=>Training.working(e).some(s=>!s.d)));allExercises=false;}focus=Math.min(Math.max(0,focus),Math.max(0,d.exercises.length-1));return focus;}
viewHome=function(){const key=selectedPlan(),p=PLANS[key],shown=S.workouts.filter(w=>w.date>=weekStart()).length,last=workoutSort().at(-1);return title('01','Hôm nay','Kỷ luật mỗi ngày. Tiến bộ từng set.')+`<section class="mission m-cut"><div class="mission-bg" aria-hidden="true">${key}</div><div class="mission-kicker">${S.draft?'ĐANG TẬP DỞ':'BUỔI TIẾP THEO'} <span>●</span></div><div class="mission-main"><div><div class="mission-label">FULL BODY</div><div class="mission-letter">${ehtml(S.draft?.planId||key)}</div></div><div class="mission-data"><b>${S.draft?S.draft.exercises.length:p.ids.length}</b><span>BÀI TẬP</span><b>${S.draft?totalSets(S.draft):exerciseCount(key)}</b><span>SET</span></div></div><p>${ehtml(S.draft?S.draft.planName:p.label)}</p><div class="mission-actions">${S.draft?b('resume','Tiếp tục buổi tập →','btn-primary btn-wide'):b('start-workout','BẮT ĐẦU TẬP →','btn-primary btn-wide')}${S.draft?'':b('plan-choose','Đổi buổi A / B / C','btn-ghost btn-wide')}</div></section><section class="week-panel"><div class="week-score"><div><div class="micro">TUẦN NÀY</div><strong>${shown}<small>/3</small></strong></div><div class="week-right"><div class="week-bars">${[0,1,2].map(i=>`<i class="${i<shown?'on':''}"></i>`).join('')}</div><div class="micro">${shown>=3?'Đã đạt mục tiêu':'Buổi hoàn thành'}</div></div></div>${weeklyStrip()}</section>${heading('01','Chương trình',`<span class="m-chip">${exerciseCount(key)} SET</span>`)}<section class="exercise-list">${p.ids.map((id,i)=>`<article class="mission-ex"><span class="ex-index">${pad(i+1)}</span><div class="grow"><b>${ehtml(LIB[id].name)}</b><small>${ehtml(LIB[id].group)} · ${plannedCount(id,key)} × ${ehtml(LIB[id].reps)}</small></div>${b('show-guide','ⓘ','btn-small btn-ghost',`data-ex="${ehtml(id)}" aria-label="Hướng dẫn ${ehtml(LIB[id].name)}"`)}</article>`).join('')}</section>${last?`<div class="m-last"><span class="micro">GẦN NHẤT</span><b>${ehtml(last.planName)}</b><span>${humanDay(last.date)} · ${fmt(last.duration||0)} phút</span></div>`:''}<p class="m-foot">Tập 3 buổi/tuần, luân phiên A → B → C. Không cần cố định ngày.</p>${trainingPanel()}`;};
viewWorkout=function(){
 const d=S.draft;activeIndex(d);
 const total=totalSets(d),done=doneSets(d),pct=total?done/total*100:0;
 const completed=d.exercises.map(e=>Training.working(e).every(s=>s.d));
 const prefix=completed.findIndex(v=>!v);
 const linePct=Math.min(100,(prefix<0?completed.length:prefix)*100/Math.max(1,completed.length-1));
 const dom=parse(original.workout()),cards=[...dom.querySelectorAll('.exercise')];
 cards.forEach((el,i)=>{
  el.classList.add('focus-ex');el.dataset.exerciseIndex=i;el.hidden=!allExercises&&i!==focus;
  const tag=document.createElement('div');tag.className='exercise-tag';
  tag.innerHTML=`<span>BÀI ${pad(i+1)} / ${pad(cards.length)}</span><span>${Training.done(d.exercises[i]).length}/${Training.working(d.exercises[i]).length} SET</span>`;
  el.prepend(tag);
  const head=el.querySelector('.card-row'),ex=d.exercises[i],guide=head?.querySelector('[data-action=show-guide]');
  if(head){head.classList.add('carbon-ex-head');if(guide){guide.textContent='Hướng dẫn ↗';guide.classList.add('carbon-guide');head.querySelector('.grow')?.append(guide);}head.insertAdjacentHTML('beforeend',pixelScene(ex.id));}
  const table=el.querySelector('.set-table.header');
  if(table){
   const label=table.children[1];if(label&&ex.unit==='kg mỗi tay')label.textContent='kg mỗi tay';
   const note=el.querySelector('.small-note'),last=[...el.querySelectorAll('.set-table')].at(-1);
   if(note&&last)last.after(note);
  }
  // Preserve all original actions and help text; collapse only secondary controls.
  const tools=document.createElement('details');tools.className='carbon-tools';tools.dataset.toolsIndex=i;
  tools.open=expandedTools.has(i);
  const summary=document.createElement('summary');summary.textContent='Tùy chỉnh bài tập';tools.append(summary);
  for(const node of [...el.children])if(node.matches('.row,.tiny'))tools.append(node);
  el.append(tools);
 });
 return `<div class="carbon-workout-head">
  <header class="carbon-plan">
   <div class="carbon-brand">GymLog VIETNE <small>${APP_VERSION}</small></div>
   <div class="carbon-edition">CARBON PERFORMANCE</div>
   <h1>${ehtml(d.planName)}</h1>
   <div class="carbon-rir">RIR ${ehtml(Training.rir(d.trainingSnapshot||{enabled:false}))} · chỉ tick set đã thực hiện</div>
  </header>
  <section class="training-hud">
   <div class="hud-left"><span class="micro">Đã tập</span><strong id="elapsed">${elapsed(d.startedAt)}</strong></div>
   <div class="hud-right"><span class="micro">Set hoàn thành</span><strong>${done}<small>/${total}</small></strong></div>
   <div class="progress-bar" role="progressbar" aria-label="Tiến độ buổi tập" aria-valuenow="${Math.round(pct)}" aria-valuemin="0" aria-valuemax="100"><div style="width:${pct}%"></div></div>
  </section>
 </div>
 <div class="workout-selector"><div class="exercise-selector" style="--exercise-count:${Math.max(1,Math.min(6,cards.length))};--track-inset:${50/Math.max(1,Math.min(6,cards.length))}%;--track-progress:${linePct}%" aria-label="Chọn bài tập">${d.exercises.map((e,i)=>`<button type="button" data-ui="focus" data-index="${i}" aria-label="Bài ${i+1}: ${ehtml(e.name)}${completed[i]?', hoàn thành':''}" aria-pressed="${!allExercises&&i===focus}" class="${completed[i]?'is-done':''}">${completed[i]?'✓':i+1}</button>`).join('')}</div></div>
 <div class="focus-deck">${cards.map(e=>e.outerHTML).join('')}</div>

 <div class="focus-controls"><button type="button" data-ui="prev" ${focus===0?'disabled':''}>← Bài trước</button><button type="button" data-ui="next" ${focus===d.exercises.length-1?'disabled':''}>Bài tiếp →</button></div>
 <div class="finish-block"><details class="carbon-session-menu"><summary>Tùy chọn ⋯</summary><div class="carbon-session-tools"><button type="button" data-ui="all" class="btn-small btn-ghost" aria-pressed="${allExercises}">${allExercises?'Một bài':'Tất cả bài'}</button>${b('cancel-workout','Hủy buổi','btn-danger btn-small')}</div></details>${b('finish-workout','HOÀN THÀNH BUỔI TẬP ✓','btn-primary btn-wide')}</div>`;
};
root.addEventListener('toggle',event=>{
 const el=event.target;
 if(!el.matches?.('.carbon-tools')||!el.isConnected||S.draft?.id!==focusId)return;
 const i=Number(el.dataset.toolsIndex);if(el.open)expandedTools.add(i);else expandedTools.delete(i);
},true);

function selectFocus(index,showAll=false){if(!S.draft||ui.tab!=='home'||!ui.working)return;focus=Math.max(0,Math.min(index,S.draft.exercises.length-1));allExercises=showAll;root.querySelectorAll('[data-exercise-index]').forEach(el=>el.hidden=!allExercises&&Number(el.dataset.exerciseIndex)!==focus);root.querySelectorAll('[data-ui=focus]').forEach(el=>el.setAttribute('aria-pressed',String(!allExercises&&Number(el.dataset.index)===focus)));const a=root.querySelector('[data-ui=all]');if(a){a.setAttribute('aria-pressed',String(allExercises));a.textContent=allExercises?'Một bài':'Tất cả bài';}const prev=root.querySelector('[data-ui=prev]'),next=root.querySelector('[data-ui=next]');if(prev)prev.disabled=focus===0;if(next)next.disabled=focus===S.draft.exercises.length-1;if(!allExercises)window.GymMotion?.panel(root.querySelector('[data-exercise-index="'+focus+'"]'));}
root.addEventListener('click',event=>{const b=event.target.closest('[data-ui]');if(!b||b.disabled)return;switch(b.dataset.ui){case 'focus':selectFocus(Number(b.dataset.index));break;case 'all':selectFocus(focus,!allExercises);break;case 'prev':selectFocus(focus-1);break;case 'next':selectFocus(focus+1);break;}});
viewHistory=function(){const dom=parse(original.history()),stats=dom.querySelector('.stats'),entries=[...dom.querySelectorAll('.history-item')],empty=dom.querySelector('.empty');return title('02','Lịch sử','Nhật ký các buổi đã hoàn thành')+`<section class="data-strip">${stats?.outerHTML||''}</section>${heading('01','Nhật ký buổi tập',`<span class="m-chip">${entries.length} BUỔI</span>`)}<section class="archive-list">${entries.length?entries.map((el,i)=>{el.classList.add('archive-entry');const n=document.createElement('span');n.className='archive-no';n.textContent=pad(entries.length-i);el.querySelector('summary').prepend(n);return el.outerHTML;}).join(''):`<div class="empty m-empty"><strong>CHƯA CÓ BUỔI TẬP</strong><p>${ehtml(empty?.textContent||'')}</p><button data-action="nav" data-to="home" class="btn-primary btn-wide">Về Hôm nay →</button></div>`}</section>`;};
function weeklyMuscleCard(section='02'){const counts=weeklyMuscleSets(S.workouts),total=Object.values(counts).reduce((n,v)=>n+v,0);return heading(section,'Set theo nhóm cơ · 7 ngày')+`<section class="analysis-panel">${Object.entries(counts).filter(([g,n])=>n>0||g!=='Khác / chưa phân loại').map(([g,n])=>`<div class="card-row"><span>${ehtml(g)}</span><b>${fmt(n)}</b></div>`).join('')}<p class="sub mt8">${fmt(total)} working set đã hoàn thành · 7 ngày gồm hôm nay. Mỗi set tính một nhóm chính; không tính warm-up hay cơ hỗ trợ.</p></section>`}
viewProgress=function(){const dom=parse(original.progress()),card=dom.querySelector('.card'),hint=dom.querySelector('.hint');if(!card)return title('03','Tiến bộ','Theo dõi sức mạnh từng bài')+`<div class="empty m-empty"><strong>CHƯA CÓ DỮ LIỆU</strong><p>Sau buổi tập đầu tiên, biểu đồ sẽ xuất hiện ở đây.</p><button data-action="nav" data-to="home" class="btn-primary btn-wide">Về Hôm nay →</button></div>`+weeklyMuscleCard('01');const select=card.querySelector('select'),label=card.querySelector('label'),chips=card.querySelector('.chips'),stats=card.querySelector('.card-row'),chart=card.querySelector('.chart'),note=card.querySelector('.sub:last-child');return title('03','Tiến bộ','Theo dõi sức mạnh từng bài')+`<section class="filter-panel">${label?.outerHTML||''}${select?.outerHTML||''}${chips?.outerHTML||''}</section>${heading('01','Phân tích sức mạnh')}<section class="analysis-panel">${stats?.outerHTML||''}${chart?.outerHTML||''}${note?.outerHTML||''}</section>${hint?.outerHTML||''}`+weeklyMuscleCard();};
// Reorganize the existing shooting journal form into distinct sections without changing its fields or handlers.
viewShoot=function(){const dom=parse(original.shoot()),stats=dom.querySelector('.stats'),form=dom.querySelector('.card'),grid=form?.querySelector('.form-grid');if(!form||!grid)return original.shoot();form.classList.add('journal-form');const fields=[...grid.children];const groups=[['01','Thông tin buổi bắn',e=>!e.querySelector('#sf-pts,#sf-out,#sf-note,#sf-seriesSize')&&!e.matches('.full:has(#sf-seriesSize)')],['02','Kết quả',e=>!!e.querySelector('#sf-pts,#sf-out,#sf-seriesSize')],['03','Ghi chú',e=>!!e.querySelector('#sf-note')]];const wrapper=document.createElement('div');wrapper.className='journal-groups';let used=new Set();for(const [n,name,test] of groups){const matched=fields.filter(e=>!used.has(e)&&test(e));if(!matched.length)continue;const section=document.createElement('section');section.className='journal-section';section.innerHTML=heading(n,name);const g=document.createElement('div');g.className='form-grid';for(const el of matched){used.add(el);g.append(el);}section.append(g);wrapper.append(section);}for(const e of fields)if(!used.has(e))wrapper.append(e);grid.replaceWith(wrapper);const uploads=form.querySelector('.upload-zone');if(uploads)uploads.insertAdjacentHTML('beforebegin',heading('04','Ảnh bia'));const rest=[...dom.children].filter(e=>e!==stats&&e!==form&&!e.classList.contains('page-head')).map(e=>e.outerHTML).join('');return title('04','Bắn súng','Nhật ký thể thao · ghi kết quả')+`<section class="data-strip">${stats?.outerHTML||''}</section>${form.outerHTML}<section class="journal-archive">${rest}</section>`;};
viewWeight=function(){const a=[...S.weights].filter(x=>Number.isFinite(Number(x.kg))).sort((x,y)=>String(x.date).localeCompare(String(y.date))),latest=a.at(-1),old=a[0],delta=a.length>1?(latest.kg-old.kg>=0?'+':'')+(latest.kg-old.kg).toFixed(1)+' kg':'—';return title('05','Cân nặng','Theo dõi xu hướng cơ thể')+`<section class="weight-hero"><div class="micro">LẦN CÂN GẦN NHẤT</div><div class="weight-number">${latest?fmt(latest.kg):'—'}<small>kg</small></div><div class="weight-meta"><span>${latest?humanDay(latest.date):'Chưa có dữ liệu'}</span><span>Thay đổi <b>${ehtml(delta)}</b></span></div></section><section class="weight-entry"><label for="weight-new">Ghi cân hôm nay (kg)</label><div class="weight-input"><input id="weight-new" type="text" inputmode="decimal" autocomplete="off" placeholder="Ví dụ 57,5" aria-label="Cân nặng hôm nay">${b('save-weight','Lưu ✓','btn-primary')}</div></section>${heading('01','Xu hướng 7 ngày')}<section class="analysis-panel">${chart(weightTrend(a),'kg trung bình 7 ngày')}<p class="sub">Trung bình những lần cân trong 7 ngày gần nhất, không phải trung bình mỗi ngày nếu thiếu dữ liệu.</p></section>${heading('02','Lịch sử cân',`<span class="m-chip">${a.length} LẦN</span>`)}<section class="weight-log">${[...a].reverse().slice(0,20).map(x=>`<div class="weight-row"><span>${humanDay(x.date)}</span><b>${fmt(x.kg)} kg</b>${b('remove-weight','✕','btn-small btn-ghost',`data-id="${ehtml(x.id)}" aria-label="Xóa lần cân ${humanDay(x.date)}"`)}</div>`).join('')||'<div class="empty">Chưa có lần cân nào.</div>'}</section>${b('v11-settings','Dữ liệu & cài đặt ↗','btn-ghost btn-wide mt12')}`;};
render=function(){root.dataset.animeTab=ui.tab;root.dataset.animeWorkout=String(ui.tab==='home'&&!!S.draft&&ui.working);original.render();for(const el of nav.querySelectorAll('[data-to]')){const icon=el.querySelector('.nav-icon');if(icon)icon.innerHTML=svg(icons[el.dataset.to]||icons.home);}for(const el of root.querySelectorAll('[data-action=toggle-set]')){const done=el.closest('.set-table').classList.contains('complete');el.setAttribute('aria-pressed',String(done));el.innerHTML=svg(done?'<path class="tick-path" d="M4 12l5 5L20 6"/>':'<path d="M5 12l4 4L19 6"/>');}window.GymMotion?.afterRender();};
// Handle a very fast boot without interfering with normal asynchronous IndexedDB initialization.
if(typeof S!=='undefined'&&S)render();
})();

