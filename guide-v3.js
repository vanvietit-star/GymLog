/* Preview 3: exercise guide presentation only. No state writes or algorithm changes. Original offline vector illustrations. */
(()=>{'use strict';
const META={"chest-machine":{"variant":"Máy đẩy ngực ngồi","phases":["Tay cầm ngang ngực","Đẩy ra trước"],"primary":["pec"],"secondary":["front-delt","triceps"],"start":"Chọn chốt tạ nhẹ, chỉnh ghế để tay cầm ngang giữa ngực.","increase":"Tăng chốt nhỏ nhất khi đủ reps."},"lat-pulldown":{"variant":"Máy kéo xô","phases":["Tay duỗi lên","Kéo thanh về ngực trên"],"primary":["lats"],"secondary":["biceps","mid-back","forearms"],"start":"Chọn tải đủ để kéo không phải ngả người lấy đà.","increase":"Tăng chốt nhỏ nhất."},"leg-press":{"variant":"Máy Leg Press 45°","phases":["Gối gập, lưng tựa","Đẩy bàn đạp"],"primary":["quads","glutes"],"secondary":["adductors","hamstrings"],"start":"Bắt đầu với tải nhẹ phù hợp máy; không so kg giữa các máy khác nhau.","increase":"Tăng tải nhỏ nhất khi hông vẫn tựa ghế."},"lateral-raise":{"variant":"Nâng tạ đơn sang ngang","phases":["Tay dọc thân","Nâng ngang vai"],"primary":["side-delt"],"secondary":["traps","front-delt"],"start":"Dùng tạ nhẹ mỗi tay; không nhún vai để nâng.","increase":"Tăng reps trước; tăng tạ từng nấc nhỏ."},"leg-curl":{"variant":"Máy gập chân ngồi","phases":["Cẳng chân gần duỗi","Gập gối về dưới ghế"],"primary":["hamstrings"],"secondary":["calves"],"start":"Chỉnh trục gối và đệm, chọn chốt nhẹ.","increase":"Tăng chốt nhỏ nhất khi không nhấc hông."},"plank":{"variant":"Plank cẳng tay","phases":["Tựa cẳng tay","Giữ thân thẳng"],"primary":["abs","obliques"],"secondary":["glutes","front-delt"],"start":"Bắt đầu không tạ, giữ thân ổn định và thở đều.","increase":"Tăng thời gian trong khoảng mục tiêu; không ép giữ khi mất tư thế."},"incline-db":{"variant":"Đẩy tạ đơn ghế nghiêng","phases":["Tạ gần ngực trên","Đẩy tạ lên"],"primary":["upper-pec"],"secondary":["front-delt","triceps"],"start":"Dùng tạ nhẹ mỗi tay, ghế nghiêng vừa phải.","increase":"Tăng từng nấc nhỏ ở cả hai tay."},"chest-row":{"variant":"Kéo tạ đơn tựa ngực ghế nghiêng","phases":["Tay buông thẳng","Kéo khuỷu về sau"],"primary":["mid-back","lats"],"secondary":["biceps","rear-delt","forearms"],"start":"Chọn tải để ngực luôn tựa đệm; hình dùng tạ đơn.","increase":"Tăng nấc nhỏ nhất; ghi kg theo cách nhất quán với thiết bị."},"goblet-squat":{"variant":"Squat ôm tạ đơn","phases":["Đứng, ôm tạ trước ngực","Hạ hông có kiểm soát"],"primary":["quads","glutes"],"secondary":["adductors","abs"],"start":"Tập không tạ trước; sau đó ôm một tạ nhẹ trước ngực.","increase":"Tăng khối lượng một quả tạ khi kiểm soát tốt."},"smith-squat":{"variant":"Squat máy Smith","phases":["Thanh trên lưng trên","Hạ hông, chân ổn định"],"primary":["quads","glutes"],"secondary":["adductors","abs"],"start":"Làm quen với thanh không thêm đĩa, chỉnh chốt an toàn.","increase":"Tăng đều tải hai bên; tính khối lượng nhất quán."},"rdl":{"variant":"Romanian Deadlift với tạ đơn","phases":["Đứng, gối hơi chùng","Đẩy hông về sau"],"primary":["hamstrings","glutes"],"secondary":["erectors","forearms","abs"],"start":"Học động tác gập hông không tạ; sau đó dùng tạ nhẹ.","increase":"Tăng từ từ khi lưng trung tính và tạ sát chân."},"db-shoulder":{"variant":"Đẩy vai tạ đơn ngồi","phases":["Tay ngang vai","Đẩy lên trên đầu"],"primary":["front-delt","side-delt"],"secondary":["triceps","traps"],"start":"Tạ nhẹ mỗi tay, ghế tựa ổn định.","increase":"Tăng từng nấc nhỏ ở cả hai tay."},"calf":{"variant":"Nhón gót đứng trên bục","phases":["Hạ gót có kiểm soát","Nhón lên bằng bắp chân"],"primary":["calves"],"secondary":["abs"],"start":"Tập với trọng lượng cơ thể trước; có thể vịn giữ thăng bằng.","increase":"Tăng reps hoặc tải nhỏ, giữ biên độ kiểm soát."},"machine-shoulder":{"variant":"Máy đẩy vai ngồi","phases":["Tay ngang vai","Đẩy lên trên đầu"],"primary":["front-delt","side-delt"],"secondary":["triceps","traps"],"start":"Chỉnh ghế và chốt tạ nhẹ trước khi đẩy.","increase":"Tăng chốt nhỏ nhất, không ưỡn lưng."},"pec-deck":{"variant":"Cable Fly đứng (biến thể của bài)","phases":["Mở tay, khuỷu hơi cong","Khép tay trước ngực"],"primary":["pec"],"secondary":["front-delt"],"start":"Chọn tải nhẹ để khuỷu hơi cong và vai không bị kéo quá sâu.","increase":"Tăng nấc nhỏ nhất khi khép tay có kiểm soát."},"cable-row":{"variant":"Kéo cáp ngồi","phases":["Tay duỗi, thân ổn định","Kéo tay cầm về bụng"],"primary":["mid-back","lats"],"secondary":["biceps","rear-delt","forearms"],"start":"Chọn tải để kéo về bụng mà thân không đung đưa.","increase":"Tăng chốt nhỏ nhất."},"split-squat":{"variant":"Split Squat tại chỗ","phases":["Đứng chân trước–sau","Hạ gối sau về sàn"],"primary":["quads","glutes"],"secondary":["adductors","hamstrings","abs"],"start":"Tập không tạ trước rồi cầm tạ nhẹ mỗi tay. Tập đều cả hai bên.","increase":"Chỉ tăng khi cả hai chân kiểm soát tốt."},"triceps":{"variant":"Triceps Pushdown với cáp","phases":["Khuỷu sát thân, tay gập","Duỗi cẳng tay xuống"],"primary":["triceps"],"secondary":["forearms"],"start":"Chọn chốt nhẹ để khuỷu giữ sát thân.","increase":"Tăng chốt nhỏ nhất khi không đè người."},"biceps":{"variant":"Biceps Curl với tạ đơn","phases":["Tay duỗi gần hết","Cuộn tạ lên"],"primary":["biceps"],"secondary":["forearms"],"start":"Dùng tạ nhẹ mỗi tay, không đưa khuỷu ra trước.","increase":"Tăng reps trước rồi tăng nấc nhỏ."},"rear-delt":{"variant":"Reverse Pec Deck (biến thể máy)","phases":["Tay trước thân","Mở tay sang ngang"],"primary":["rear-delt"],"secondary":["mid-back","traps"],"start":"Dùng mức tạ nhẹ; ưu tiên vai sau, không hất thân.","increase":"Tăng reps trước, sau đó nấc nhỏ."},"hip-thrust":{"variant":"Hip Thrust tựa ghế","phases":["Hông hạ gần sàn","Nâng hông, thân ngang"],"primary":["glutes"],"secondary":["hamstrings","adductors","abs"],"start":"Tập không tạ trước; nếu dùng thanh tạ, dùng đệm hông.","increase":"Tăng tải nhỏ khi không ưỡn thắt lưng."},"extension":{"variant":"Máy duỗi chân ngồi","phases":["Gối gập","Duỗi gối có kiểm soát"],"primary":["quads"],"secondary":[],"start":"Chỉnh trục gối, tập tải nhẹ và biên độ thoải mái.","increase":"Tăng chốt nhỏ nhất, không giật tạ."},"dead-bug":{"variant":"Dead Bug đối bên","phases":["Tay lên, hông/gối gập","Duỗi tay và chân đối bên"],"primary":["abs","obliques"],"secondary":[],"start":"Tập không tạ, chỉ duỗi đến mức giữ lưng thấp ổn định. Tập đều hai bên.","increase":"Tăng reps có kiểm soát hoặc biên độ; không cần thêm tạ."},"knee-raise":{"variant":"Nâng gối treo xà","phases":["Treo, thân ổn định","Nâng gối lên"],"primary":["abs","hip-flexors"],"secondary":["obliques","forearms","lats"],"start":"Tập không tạ; nếu khó, dùng ghế có tựa lưng hoặc giảm biên độ.","increase":"Tăng reps khi không đu người; không cần thêm tạ."}};
const names={pec:'Ngực', 'upper-pec':'Ngực trên','front-delt':'Vai trước','side-delt':'Vai giữa','rear-delt':'Vai sau',triceps:'Tay sau',biceps:'Tay trước',forearms:'Cẳng tay',lats:'Cơ xô','mid-back':'Lưng giữa',traps:'Cơ thang',erectors:'Cơ dựng sống',quads:'Đùi trước',hamstrings:'Đùi sau',glutes:'Mông',adductors:'Đùi trong',calves:'Bắp chân',abs:'Bụng trước',obliques:'Bụng bên','hip-flexors':'Gập hông'};
// Original anterior/posterior body schematic. Each colored path is a muscle region, not an anatomical atlas.
const mirror=(path)=>`<path d="${path}"/><path d="${path}" transform="translate(100 0) scale(-1 1)"/>`;
const region=(id,path,both=true)=>({id,markup:both?mirror(path):`<path d="${path}"/>`});
// Draw a symmetric silhouette using a centered torso and mirrored limbs. Front/back regions are independent.
const base=`<ellipse cx="50" cy="15" rx="10" ry="13" fill="#85818a"/><path d="M44 26 L43 33 Q27 32 23 44 L21 65 L12 93 Q9 102 14 109 L20 108 L28 88 L35 69 L35 91 Q29 107 34 130 L39 168 L40 199 L34 211 Q35 217 45 215 L49 202 L48 170 L49 136 L50 121 L51 136 L52 170 L51 202 L55 215 Q65 217 66 211 L60 199 L61 168 L66 130 Q71 107 65 91 L65 69 L72 88 L80 108 L86 109 Q91 102 88 93 L79 65 L77 44 Q73 32 57 33 L56 26Z" fill="#77737d" stroke="#403d45" stroke-width="1.5"/>`;
const anterior=[region('upper-pec','M48 39 Q36 33 29 42 L33 48 L48 46Z'),region('pec','M48 47 L33 48 Q31 60 37 62 L48 60Z'),region('front-delt','M30 38 Q22 40 23 52 L31 58 L33 47Z'),region('side-delt','M24 41 Q19 46 22 57 L26 59 L27 47Z'),region('biceps','M28 58 Q22 60 23 76 L28 80 L33 67 L32 60Z'),region('forearms','M22 79 L16 94 Q12 101 16 105 L20 102 L26 84Z'),region('abs','M42 63 H49 V96 L44 99 L41 90Z'),region('obliques','M35 63 L41 66 L40 91 L45 101 L38 98 L35 87Z'),region('hip-flexors','M37 100 L44 102 L48 117 L41 122Z'),region('adductors','M43 122 L48 119 L47 150 L43 158 L41 141Z'),region('quads','M35 115 Q43 111 43 126 L42 158 L39 167 L35 151 L33 133Z'),region('calves','M40 174 L44 177 L45 198 L41 201Z')];
const posterior=[region('traps','M48 33 L43 32 L33 42 L39 54 L48 67Z'),region('rear-delt','M30 38 Q22 40 23 53 L29 59 L34 47Z'),region('side-delt','M24 41 Q19 46 22 57 L26 59 L27 47Z'),region('mid-back','M48 55 L40 55 L36 66 L44 76 L49 73Z'),region('lats','M34 56 L40 65 L47 76 L45 93 L36 85 L32 68Z'),region('erectors','M46 77 L49 73 L49 99 L46 104 L43 96Z'),region('triceps','M30 58 L24 58 L22 72 L27 81 L32 68Z'),region('forearms','M22 79 L16 94 Q12 101 16 105 L20 102 L26 84Z'),region('glutes','M35 96 Q41 95 48 102 L48 116 Q39 123 34 114Z'),region('adductors','M43 122 L48 119 L47 150 L43 158 L41 141Z'),region('hamstrings','M35 120 Q40 119 44 125 L43 152 L39 168 L35 151 L33 133Z'),region('calves','M40 171 Q34 181 40 194 L44 202 L46 186 Q45 177 40 171Z')];
function anatomy(meta){const figure=(parts,label)=>`<div><svg viewBox="0 0 100 220" aria-label="${label}" role="img">${base}${parts.map(({id,markup})=>{const ids=id==='upper-pec'&&meta.primary.includes('pec')?['pec']:id==='pec'&&meta.primary.includes('upper-pec')?[]:[id];const col=ids.some(k=>meta.primary.includes(k))?'#f04a60':ids.some(k=>meta.secondary.includes(k))?'#e0ad68':'#96919a';return `<g fill="${col}" stroke="#29272e" stroke-width=".9" stroke-linejoin="round">${markup}</g>`}).join('')}</svg><span>${label}</span></div>`;return `<div class="guide3-anatomy">${figure(anterior,'MẶT TRƯỚC')}${figure(posterior,'MẶT SAU')}</div><div class="guide3-muscles"><div><i class="primary"></i><b>Cơ chính</b><span>${meta.primary.map(k=>names[k]).join(' · ')}</span></div><div><i class="secondary"></i><b>Cơ phụ / hỗ trợ</b><span>${meta.secondary.length?meta.secondary.map(k=>names[k]).join(' · '):'Không tô riêng'}</span></div></div>`;}
const fallback=showGuide;
let activeSlot=null;
// Capture only the exact slot of a guide click. No state mutation.
document.addEventListener('click',e=>{const btn=e.target.closest('[data-action="show-guide"]');activeSlot=btn?.closest('[data-exercise-index]')?.dataset.exerciseIndex??null;},true);
function unitLabel(unit){return unit==='giây'?'giây':unit==='lần'?'lần':'reps';}
function weightNote(ex){if(ex.unit==='giây'||ex.unit==='lần')return 'Dùng trọng lượng cơ thể; ô kg có thể để trống.';if(ex.unit==='kg mỗi tay')return 'Nhập kg của một quả tạ (mỗi tay), không cộng hai tay.';if(ex.id==='goblet-squat')return 'Nhập kg của một quả tạ ôm trước ngực.';if(ex.id==='rdl'||ex.id==='chest-row'||ex.id==='rear-delt'||ex.id==='hip-thrust'||ex.id==='calf'||ex.id==='pec-deck')return 'Ghi kg theo cùng một quy ước với thiết bị/biến thể ở mỗi buổi (ví dụ kg mỗi tay với tạ đơn hoặc tổng tải với thanh tạ). App không tự quy đổi.';return 'Ghi kg trên máy hoặc tổng tải theo cách nhất quán; không so trực tiếp giữa máy khác nhau.';}

const REDUCE=matchMedia('(prefers-reduced-motion: reduce)');
let playerToken=0;
function escAttr(v){return String(v).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
function buildPlayerMarkup(id,m){
  return `<div class="guide3-player" data-guide-player="${ehtml(id)}" data-phase="a" data-running="${REDUCE.matches?'0':'1'}" aria-label="Minh họa chuyển động: ${ehtml(m.phases[0])} rồi ${ehtml(m.phases[1])}"><div class="guide3-player-stage"><div class="guide3-player-loading">Đang tải minh họa chuyển động…</div></div><div class="guide3-player-controls"><button type="button" class="btn-small btn-ghost" data-guide-control="toggle" aria-label="Tạm dừng hoặc phát minh họa">${REDUCE.matches?'Phát':'Tạm dừng'}</button><button type="button" class="btn-small btn-ghost" data-guide-control="replay" aria-label="Phát lại minh họa">Phát lại</button></div></div>`;
}
function normalizeGuideSvg(svgText,label){
  try{
    const doc=new DOMParser().parseFromString(svgText,'image/svg+xml');
    const parsed=doc.querySelector('parsererror');
    if(parsed)return null;
    const src=doc.documentElement;
    const groups=[...src.children].filter(n=>n.tagName&&n.tagName.toLowerCase()==='g');
    if(groups.length<2)return null;
    const toPhase=(node,phase)=>{
      const clone=node.cloneNode(true);
      let t=clone.getAttribute('transform')||'';
      t=t.replace(/translate\(\s*160(?:\.0+)?[ ,]+0(?:\.0+)?\s*\)/,'translate(0 0)');
      clone.setAttribute('transform',t||'translate(0 0)');
      clone.classList.add('guide3-svg-phase',phase);
      return clone.outerHTML;
    };
    const viewBox=src.getAttribute('viewBox')||'0 0 320 156';
    const vb=viewBox.trim().split(/\s+/).map(Number);
    const width=(vb[2]||320)/2;
    const height=(vb[3]||156);
    const phaseA=toPhase(groups[0],'phase-a');
    const phaseB=toPhase(groups[1],'phase-b');
    return `<svg class="guide3-player-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escAttr(label)}" preserveAspectRatio="xMidYMid meet"><g class="guide3-svg-phase phase-a">${phaseA}</g><g class="guide3-svg-phase phase-b">${phaseB}</g></svg>`;
  }catch(err){return null;}
}
function attachPlayerControls(root){
  if(!root||root.dataset.bound==='1')return;
  root.dataset.bound='1';
  const toggle=root.querySelector('[data-guide-control="toggle"]');
  const replay=root.querySelector('[data-guide-control="replay"]');
  const setToggleLabel=()=>{if(toggle)toggle.textContent=root.dataset.running==='1'?'Tạm dừng':'Phát';};
  const stop=()=>{root.dataset.running='0'; if(root._timer){clearInterval(root._timer);root._timer=0;} setToggleLabel();};
  const tick=()=>{root.dataset.phase=root.dataset.phase==='a'?'b':'a';};
  const start=()=>{if(root.dataset.running==='1')return; root.dataset.running='1'; if(!REDUCE.matches)root._timer=setInterval(tick,1350); setToggleLabel();};
  const replayFn=()=>{root.dataset.phase='a'; stop(); if(!REDUCE.matches){setTimeout(()=>{root.dataset.phase='b';},110); setTimeout(()=>{root.dataset.phase='a';},1500); setTimeout(start,2810);} else setToggleLabel();};
  if(root.dataset.running==='1'&&!REDUCE.matches)root._timer=setInterval(tick,1350); else root.dataset.running='0';
  setToggleLabel();
  toggle?.addEventListener('click',()=>{if(root.dataset.running==='1')stop();else start();});
  replay?.addEventListener('click',replayFn);
  root._cleanup=stop;
}
async function mountGuidePlayers(){
  const token=++playerToken;
  const roots=[...document.querySelectorAll('[data-guide-player]:not([data-mounted])')];
  for(const root of roots){
    root.dataset.mounted='1';
    const id=root.dataset.guidePlayer;
    const stage=root.querySelector('.guide3-player-stage');
    if(!stage)continue;
    const info=META[id];
    try{
      const res=await fetch(`./guides/${id}.svg`,{cache:'force-cache'});
      const text=await res.text();
      if(token!==playerToken) return;
      const svg=normalizeGuideSvg(text,`${info?.variant||id}: ${info?.phases?.join(' → ')||''}`);
      if(svg){
        stage.innerHTML=svg;
        attachPlayerControls(root);
      }else{
        stage.innerHTML=`<img class="guide3-motion" src="./guides/${ehtml(id)}.svg" alt="${ehtml((info?.variant||id)+': '+(info?.phases||[]).join(' → '))}" width="320" height="156">`;
        root.querySelector('.guide3-player-controls')?.remove();
      }
    }catch(err){
      stage.innerHTML=`<img class="guide3-motion" src="./guides/${ehtml(id)}.svg" alt="${ehtml((info?.variant||id)+': '+(info?.phases||[]).join(' → '))}" width="320" height="156">`;
      root.querySelector('.guide3-player-controls')?.remove();
    }
  }
}
function cleanupGuidePlayers(){
  playerToken++;
  document.querySelectorAll('[data-guide-player]').forEach(root=>{if(root._cleanup)root._cleanup();});
}
addEventListener('beforeunload',cleanupGuidePlayers);
document.addEventListener('click',e=>{const close=e.target.closest('[data-action="close-modal"]'); if(close)cleanupGuidePlayers();},true);
function guide3(id,name){const cat=LIB[id],m=META[id];if(!cat||!m){return fallback(id,name);}const candidate=activeSlot!==null&&S?.draft?.exercises?.[Number(activeSlot)];const live=candidate&&candidate.id===id?candidate:null;activeSlot=null;const ex=live||cat;const n=live?Training.working(live).length:plannedCount(id);const reps=String(ex.reps||cat.reps).replace(/-/g,'–');const unit=ex.unit||cat.unit,repUnit=unitLabel(unit);const timerRest=Number(ex.rest||cat.rest);const compound=['chest-machine','lat-pulldown','leg-press','incline-db','chest-row','goblet-squat','smith-squat','rdl','db-shoulder','machine-shoulder','cable-row','split-squat','hip-thrust'];const rest=timerRest;const rows=Array.from({length:n},(_,i)=>`<div><span>SET ${String(i+1).padStart(2,'0')}</span><b>${ehtml(reps)} ${repUnit}</b>${live?`<span class="guide3-done">${Training.working(live)[i].d?'✓':'—'}</span>`:''}</div>`).join('');const note=id==='split-squat'||id==='dead-bug'?'<p class="guide3-note">Thực hiện đều hai bên; với bài một bên, hoàn thành cả hai bên trước khi tick một set. Giữ cách ghi reps nhất quán.</p>':'';const advice=(unit==='giây'||unit==='lần')?'Khi hoàn thành đủ set ở mức trên của khoảng mục tiêu với tư thế tốt, tăng thời gian hoặc độ khó từng chút; không cần thêm tạ.':'Chọn tạ để cuối set còn RIR '+Training.rir(S.draft?.trainingSnapshot||Training.config(S))+' reps đúng kỹ thuật. Khi tất cả set đạt mức reps cao nhất với cùng tải và tư thế ổn định, cân nhắc tăng mức nhỏ nhất ở buổi sau.';
cleanupGuidePlayers();
modal(`<section class="guide3"><header class="guide3-head"><div><span>HƯỚNG DẪN / ANIME 11</span><h2>${ehtml(cat.name)}</h2><p>${ehtml(cat.gear)} · ${ehtml(cat.group)}</p></div>${b('close-modal','✕','btn-small btn-ghost','aria-label="Đóng hướng dẫn"')}</header><div class="guide3-body"><div class="guide3-stats"><div><small>SET</small><b>${n}</b></div><div><small>${unit==='giây'?'GIÂY':unit==='lần'?'LẦN':'REPS'} / SET</small><b>${ehtml(reps)}</b></div><div><small>NGHỈ GỢI Ý</small><b>${rest}<sup>s</sup></b></div></div><p class="guide3-note">${live?'Theo số set trong buổi đang tập.':'Theo chương trình mặc định.'} Timer app: ${timerRest} giây. Có thể nghỉ thêm nếu chưa hồi phục.</p><div class="guide3-sets">${rows}</div>${live?`<p class="guide3-note">Warm-up: ${live.sets.filter(s=>s.kind==='warmup'&&s.d).length}/${live.sets.filter(s=>s.kind==='warmup').length} · nghỉ 60 giây. Không tính working set.</p>`:''}<p class="guide3-note">Với bài chính: khởi động 1–2 set nhẹ, ví dụ 8–10 reps ở khoảng một nửa mức working, rồi 4–6 reps nhẹ hơn working nếu cần. Không tập khởi động đến mệt; không bắt buộc cho core.</p>${note}<h3><span>01</span> Động tác</h3><div class="guide3-variant">${ehtml(m.variant)}</div><img class="guide3-motion" src="./guides/${ehtml(id)}.svg" alt="${ehtml(m.variant+': '+m.phases.join(' → '))}" width="320" height="156"><div class="guide3-phases"><div><b>A</b>${ehtml(m.phases[0])}</div><div><b>B</b>${ehtml(m.phases[1])}</div></div><p class="guide3-note">Hai tư thế minh họa riêng cho biến thể được ghi bên trên. Chưa có animation trung gian đã kiểm chứng; đây chỉ là sơ đồ gợi nhớ.</p><section class="private-video-guide" data-private-video-guide="${ehtml(id)}"></section><h3><span>02</span> Nhóm cơ</h3>${anatomy(m)}<p class="guide3-note">Vùng màu là sơ đồ nhóm cơ tương đối, không phải bản giải phẫu chi tiết. Mức tham gia thay đổi theo biến thể và kỹ thuật.</p><h3><span>03</span> Cách thực hiện</h3><p>${ehtml(cat.steps)}</p><h3><span>04</span> Lỗi thường gặp</h3><p>${ehtml(cat.errors)}</p><h3><span>05</span> Chọn mức tạ & tăng tạ</h3><div class="guide3-tips"><b>Khởi đầu</b><p>${ehtml(m.start)}</p><b>Cách ghi</b><p>${ehtml(weightNote(cat))}</p><b>Tăng dần</b><p>${ehtml(advice)} ${ehtml(m.increase)}</p>${live?`<b>Gợi ý từ lịch sử app</b><p>${ehtml(recommendation(live))}</p>`:''}</div><div class="hint">Minh họa dùng đúng biến thể thiết bị của từng bài có sẵn trong app. Nếu phòng gym dùng máy khác đáng kể hoặc có đau bất thường, ưu tiên hướng dẫn trực tiếp từ HLV.</div><a class="btn-primary btn-wide guide3-video" target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/results?search_query=${encodeURIComponent(cat.name+' proper form exercise')}">Xem video động tác (cần mạng) ↗</a></div></section>`,'guide');
requestAnimationFrame(()=>mountGuidePlayers());}
showGuide=guide3;
})();
