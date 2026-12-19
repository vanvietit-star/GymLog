/* VIETNE analytics presentation only. All calculations come from GymAnalytics. */
(()=>{
'use strict';
const root=document.querySelector('#app');if(!root)return;
const fallback=viewProgress;
let period=30,tab='overview',selected='',metric='weight',showDetail=false,selectedGroup='';
const h=ehtml,n=x=>x==null?'—':fmt(x),signed=x=>x==null?'—':(x>0?'+':'')+n(x);
const time=m=>{const whole=Math.round(m);return whole>=60?Math.floor(whole/60)+'h '+whole%60+'m':whole+' phút';};
const button=(attr,value,label,on)=>'<button type="button" class="an-control'+(on?' an-active':'')+'" '+attr+'="'+h(String(value))+'" aria-pressed="'+!!on+'">'+h(label)+'</button>';
const panel=(title,body,cls='')=>'<section class="an-panel '+cls+'">'+(title?'<h2 class="an-heading">'+h(title)+'</h2>':'')+body+'</section>';
const disclosure=(title,body)=>'<details class="an-disclosure"><summary>'+h(title)+'</summary>'+body+'</details>';
const empty=message=>'<p class="an-empty">'+h(message)+'</p>';
const groupNames=[['chest','Ngực',['Ngực']],['shoulder','Vai',['Vai giữa','Vai sau','Vai (đẩy)']],['back','Xô & lưng',['Xô (kéo dọc)','Lưng (kéo ngang)']],['biceps','Tay trước',['Tay trước']],['triceps','Tay sau',['Tay sau']],['legs','Chân / mông',['Chân / mông']],['core','Core',['Core']]];
const knownGroups=new Set(groupNames.flatMap(g=>g[2]));
function mapGroups(m){
 const other=[...new Set([...Object.keys(m.actual),...Object.keys(m.target)])].filter(k=>!knownGroups.has(k));
 return [...groupNames,['other','Khác / chưa phân loại',other]].map(([id,name,keys])=>({id,name,keys,actual:keys.reduce((s,k)=>s+(m.actual[k]||0),0),target:keys.reduce((s,k)=>s+(m.target[k]||0),0)}));
}
const countLabel=(g,m)=>m.comparable&&g.target>0?n(g.actual)+' / '+n(g.target)+' set':n(g.actual)+' set';
// Discrete counts are independent of plan target and not a fitness/recovery score.
const colors=['#343438','#854352','#c34b62','#f23853'];
const color=count=>colors[count===0?0:count<=3?1:count<=6?2:3];
// Purpose-built data visualization: symmetrical, stylized muscle regions (not an anatomical diagnosis).
// Coordinates are local to each figure; the actual count is attached to each region, not each side.
function bodyFigure(x,back,groups){
 const region=(id,paths)=>'<g data-an-group="'+h(id)+'" class="an-region" fill="'+color(groups[id].actual)+'">'+paths+'</g>';
 const pair=path=>'<path d="'+path+'"/><path transform="scale(-1 1)" d="'+path+'"/>';
 const neutral=pair('M-29 54Q-45 67 -42 89L-37 117 -41 145 -36 164 -28 161 -25 145 -28 115 -24 94Z');
 const head='<path fill="#a5a5a7" d="M-12 3Q0 -4 12 3Q18 8 15 21L11 29 7 32 8 42 -8 42 -7 32 -11 29 -15 21Q-18 8 -12 3Z"/>';
 const torso='<path fill="#343438" d="M-9 37Q-22 40 -35 51L-28 79 -22 108 -26 143Q0 156 26 143L22 108 28 79 35 51Q22 40 9 37Z"/>';
 const shoulder=region('shoulder',pair('M-11 41Q-23 39 -33 46Q-43 52 -43 65L-32 78 -24 65 -17 55Z'));
 const chest=back?region('back',pair('M-19 59L-30 78 -22 108 -9 120 -2 100 -2 57Z')):region('chest',pair('M-3 47Q-13 42 -22 49L-28 67Q-25 79 -13 79L-2 72Z'));
 const abdomen=back?'<path fill="#343438" d="M0 43L-13 48 -3 80 -5 109 0 121 5 109 3 80 13 48Z"/>':region('core','<path d="M-13 83L-3 79 -3 121 -12 134 -20 112 -18 88Z"/><path d="M13 83L3 79 3 121 12 134 20 112 18 88Z"/><path fill="none" d="M-16 96H16M-14 109H14"/>');
 const arms=region(back?'triceps':'biceps',pair('M-33 76Q-41 69 -42 84L-39 111 -32 122 -27 111 -25 99Z'));
 const shorts='<path fill="#242426" d="M-25 126L-30 154 -26 174 -5 179 0 159 5 179 26 174 30 154 25 126 0 140Z"/>';
 const thighs=region('legs',pair('M-29 170L-26 213 -17 231 -8 226 -6 201 -5 178 -17 180Z'));
 const calves=region('legs',pair('M-17 230L-25 241 -23 266 -15 282 -8 279 -5 249 -9 231 -15 236Z'));
 const feet=pair('M-15 279L-15 289 -23 295Q-24 302 -14 302L-4 301 -3 292 -8 279Z');
 return '<g transform="translate('+x+' 7)" stroke="#161618" stroke-width="1.5" stroke-linejoin="round">'+head+torso+'<g fill="#a5a5a7">'+neutral+feet+'</g>'+shoulder+chest+abdomen+arms+shorts+thighs+calves+'</g>';
}
function muscleMap(groups,m){
 const by=Object.fromEntries(groups.map(g=>[g.id,g]));
 const lead=(id,right,y,px,py)=>{const g=by[id],x=right?290:70,anchor=right?'start':'end',edge=right?286:74,bend=right?280:80,label=id==='legs'?'Chân':g.name;
  return '<g data-an-group="'+id+'" role="button" tabindex="0" aria-label="'+h(g.name+': '+countLabel(g,m))+'" aria-pressed="'+(selectedGroup===id)+'" class="an-map-label"><rect x="'+(right?286:0)+'" y="'+(y-22)+'" width="74" height="54" rx="3" fill="transparent"/><path d="M'+edge+' '+(y+10)+' H'+bend+' L'+px+' '+py+'" fill="none" stroke="#bdbdc1" stroke-width="1.15"/><circle cx="'+px+'" cy="'+py+'" r="2.6" fill="#e9e9eb"/><text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" class="an-map-name">'+h(label)+'</text><text x="'+x+'" y="'+(y+15)+'" text-anchor="'+anchor+'" class="an-map-count">'+h(m.comparable&&g.target>0?n(g.actual)+'/'+n(g.target):n(g.actual)+' set')+'</text></g>';
 };
 return '<svg id="an-muscle-map" viewBox="0 0 360 337" aria-label="Sơ đồ nhóm cơ trước và sau; số liệu working set trong 7 ngày">'+bodyFigure(122,false,by)+bodyFigure(238,true,by)+lead('chest',false,41,111,68)+lead('biceps',false,100,87,105)+lead('core',false,160,114,121)+lead('legs',false,220,102,203)+lead('shoulder',true,35,271,60)+lead('back',true,93,253,93)+lead('triceps',true,153,274,117)+'<text class="an-map-name" x="122" y="327" text-anchor="middle">Trước</text><text class="an-map-name" x="238" y="327" text-anchor="middle">Sau</text></svg>';
}
function muscleDetails(group,d,rows){
 const recent=rows.filter(w=>w.date>=GymAnalytics.shift(d.today,-6)), exercises=new Map();
 for(const w of recent)for(const e of w.exercises||[]){const key=primarySetGroup(e);if(!group.keys.includes(key))continue;const count=GymAnalytics.sets(e).length;if(!count)continue;const name=LIB[e.id]?.name||e.name||'Bài cũ',id=JSON.stringify([e.id,e.unit,name,key]);const item=exercises.get(id)||{name,count:0};item.count+=count;exercises.set(id,item);}
 const breakdown=group.keys.map(key=>'<div class="an-line"><span>'+h(key)+'</span><b>'+h(countLabel({actual:d.muscle.actual[key]||0,target:d.muscle.target[key]||0},d.muscle))+'</b></div>').join('');
 return '<section id="an-muscle-detail" class="an-panel"><div class="an-line"><h2>'+h(group.name)+'</h2><strong>'+h(countLabel(group,d.muscle))+'</strong></div>'+(group.keys.length>1?breakdown:'')+(!exercises.size?empty('Chưa có working set trong 7 ngày.'): '<h3>Bài tập đã ghi</h3>'+[...exercises.values()].sort((a,b)=>b.count-a.count).map(e=>'<div class="an-line"><span>'+h(e.name)+'</span><b>'+h(n(e.count)+' set')+'</b></div>').join(''))+'</section>';
}
function muscles(d,rows){
 const m=d.muscle,groups=mapGroups(m),other=groups.find(g=>g.id==='other'),chosen=groups.find(g=>g.id===selectedGroup);
 return panel('Nhóm cơ · 7 ngày','<p class="an-muted">'+h(m.sessions+' buổi · '+(m.comparable?'Đủ vòng A/B/C':'Chưa đủ dữ liệu A/B/C để đối chiếu cả vòng.'))+'</p>'+muscleMap(groups,m)+'<div class="an-legend"><span>Set đã tập</span>'+colors.map((c,i)=>'<span class="an-legend-item"><i style="background:'+c+'"></i>'+['0','1–3','4–6','7+'][i]+'</span>').join('')+'</div><p class="an-muted">'+h(m.comparable?'Mỗi set tính một nhóm chính. Mốc tham khảo A/B/C ở phase hiện tại; không phải số set tối ưu sinh học.':'Mỗi set tính một nhóm chính. Chỉ hiển thị set đã tập, chưa so với mục tiêu.')+'</p><p class="an-hint">Chạm vùng cơ hoặc số set để xem chi tiết.</p>'+(other.actual||other.target?'<button class="an-other" type="button" data-an-group="other" aria-pressed="'+(selectedGroup==='other')+'">'+h(other.name)+' <b>'+h(countLabel(other,m))+'</b></button>':''),'an-muscle-panel')+(chosen?muscleDetails(chosen,d,rows):'');
}
function heat(a){const offset=(new Date(a[0].date+'T00:00:00Z').getUTCDay()+6)%7,cols=Math.ceil((a.length+offset)/7),width=cols*17+2;
 return '<svg class="an-heat" role="img" aria-label="Lịch tập '+a.length+' ngày" viewBox="0 0 '+width+' 120">'+a.map((d,i)=>{const k=i+offset;return '<rect x="'+(Math.floor(k/7)*17+1)+'" y="'+((k%7)*17+1)+'" width="14" height="14" rx="2" fill="'+(d.count?'#ed435c':'#343438')+'"><title>'+h(humanDay(d.date)+': '+d.count+' buổi')+'</title></rect>';}).join('')+'</svg><p class="an-muted">'+h(humanDay(a[0].date)+' – '+humanDay(a.at(-1).date)+' · Đỏ: có buổi tập · Mỗi cột là một tuần; hàng từ thứ Hai đến Chủ nhật.')+'</p>';}
function comparisonText(c,e){if(!c)return 'Chưa đủ dữ liệu so sánh';if(c.kind==='sameLoad')return c.delta===0?'Reps cao nhất giữ nguyên':signed(c.delta)+' reps cùng mức tạ';if(c.kind==='maxLoad')return 'Tạ cao nhất '+n(c.from)+' → '+n(c.to)+' '+e.unit+(c.pct==null?'':' ('+signed(c.pct)+'% mức tạ)');if(c.kind==='estimate')return '1RM ước tính '+n(c.from)+' → '+n(c.to)+' '+e.unit+' ('+signed(c.pct)+'%)';return n(c.from)+' → '+n(c.to)+' '+c.kind+' ('+signed(c.delta)+')';}
const tone=c=>!c||c.kind==='maxLoad'||c.delta===0?'an-neutral':c.delta>0?'an-good':'an-watch';
const loaded=e=>e.unit==='kg'||e.unit==='kg mỗi tay';
const periodText=e=>humanDay(e.items[0].date)+(e.items.length>1?' – '+humanDay(e.items.at(-1).date):'');
function topSet(e,item){return loaded(e)?n(item.maxW)+' '+e.unit+' × '+n(item.atMax):n(item.maxR)+' '+e.unit;}
function pairLine(label,a,b,cls=''){return '<div class="an-pair"><span>'+h(label)+'</span><b>'+h(a)+'</b><span aria-hidden="true">→</span><strong class="'+cls+'">'+h(b)+'</strong></div>';}
function progressRow(e,compact=false){
 const a=e.items[0],b=e.items.at(-1),c=e.comparison,multi=e.items.length>1,cls=tone(c);
 let data=multi?(loaded(e)?pairLine('Mức tạ',n(a.maxW)+' '+e.unit,n(b.maxW)+' '+e.unit,c?.kind!=='maxLoad'&&b.maxW>a.maxW&&b.atMax>=a.atMax?'an-good':'')+pairLine('Reps',n(a.atMax),n(b.atMax),a.maxW===b.maxW?cls:''):pairLine(e.unit==='giây'?'Thời gian':'Reps',n(a.maxR)+' '+e.unit,n(b.maxR)+' '+e.unit,cls)):'<div class="an-single">'+h(topSet(e,b))+'</div>';
 if(compact)data='<div class="an-compact-compare">'+h(topSet(e,a))+(multi?' <span aria-hidden="true">→</span> <b class="'+cls+'">'+h(topSet(e,b))+'</b>':'')+'</div>';
 return '<button type="button" class="an-ex-row" data-an-ex="'+h(e.key)+'"><span class="an-ex-content"><span class="an-ex-title"><b>'+h(e.name)+'</b>'+(!compact?'<small>'+h(periodText(e))+'</small>':'')+'</span>'+data+'<small class="'+cls+'">'+h(comparisonText(c,e))+'</small>'+(!compact&&multi?'<small class="an-muted">'+h(a.sets.length+' → '+b.sets.length+' set'+(a.volume!=null&&b.volume!=null?' · Volume '+n(a.volume)+' → '+n(b.volume):''))+'</small>':'')+'</span><span class="an-chevron" aria-hidden="true">›</span></button>';
}
const metricInfo={weight:'Mức tạ cao nhất',reps:'Reps cao nhất',volume:'Volume (tạ × reps)',est1rm:'1RM ước tính'};
function detail(e,d){
 const a=e.items[0],b=e.items.at(-1),c=e.comparison,metrics=loaded(e)?[['weight','Mức tạ'],['reps','Reps'],['volume','Volume'],['est1rm','1RM ước tính']]:[['reps',e.unit==='giây'?'Thời gian':'Reps']];
 if(!metrics.some(m=>m[0]===metric))metric=metrics[0][0];
 const pts=GymAnalytics.metricPoints(e,metric),last=pts.at(-1)?.y,best=pts.length?Math.max(...pts.map(x=>x.y)):null,unit=metric==='volume'?e.unit+' × reps':metric==='reps'?(e.unit==='giây'?'giây':'reps'):e.unit;
 const comparison=e.items.length>1?'<div class="an-detail-compare"><div><small>Mốc đầu</small><strong>'+h(topSet(e,a))+'</strong></div><span aria-hidden="true">→</span><div><small>Gần nhất</small><strong class="'+tone(c)+'">'+h(topSet(e,b))+'</strong></div></div>':'<div class="an-single">'+h(topSet(e,b))+'</div>';
 return '<div id="an-detail"><button type="button" class="an-back" data-an-back>← Tất cả bài tập</button>'+panel(e.name,'<p class="an-muted">'+h(periodText(e))+'</p>'+comparison+'<p class="'+tone(c)+'">'+h(comparisonText(c,e))+'</p><div class="an-chips an-metrics" role="group" aria-label="Chỉ số biểu đồ">'+metrics.map(([v,l])=>button('data-an-metric',v,l,v===metric)).join('')+'</div><h3>'+h(e.unit==='giây'?'Thời gian cao nhất':metricInfo[metric])+'</h3><div class="an-grid"><div><small>GẦN NHẤT</small><strong>'+h(n(last))+'</strong><small>'+h(unit)+'</small></div><div><small>TỐT NHẤT</small><strong>'+h(n(best))+'</strong><small>'+h(unit)+'</small></div></div>'+chart(pts,unit)+'<p class="an-muted">'+h(pts.length+' lần ghi nhận · Biểu đồ tối đa 40 lần gần nhất. '+(metric==='est1rm'?'Epley, chỉ set 1–12 reps; không phải mức tạ nên thử.':metric==='reps'?'Reps cao nhất trong một set, cần xem cùng mức tạ.':metric==='volume'?'Tổng tải ghi nhận × reps; kg mỗi tay không nhân đôi.':''))+'</p><label class="an-select-label" for="an-ex">Đổi bài tập</label><select id="an-ex">'+d.exercises.map(x=>'<option value="'+h(x.key)+'" '+(x.key===e.key?'selected':'')+'>'+h(x.name+' · '+(x.unit==='unknown'?'đơn vị cũ chưa rõ':x.unit))+'</option>').join('')+'</select>')+panel('Các buổi gần đây','<p class="an-muted">'+h(loaded(e)?e.unit+' × reps':e.unit)+'</p><div class="an-recent">'+e.items.slice(-5).reverse().map(i=>'<div class="an-line"><span>'+h(humanDay(i.date))+'</span><b>'+h(i.sets.map(s=>e.unit==='giây'?n(s.r)+'s':(loaded(e)?n(s.w)+' × ':'')+n(s.r)).join(' · '))+'</b></div>').join('')+'</div>')+'</div>';
}
function progress(d){
 const chosen=d.exercises.find(e=>e.key===selected);
 if(showDetail&&chosen)return detail(chosen,d);
 const missing=d.mainIds.filter(id=>!d.exercises.some(e=>e.id===id));
 return '<div id="an-progress-list">'+panel('Tiến bộ từng bài',!d.exercises.length?empty('Chưa có bài tập trong kỳ. '+(d.lifetime?'Chọn kỳ khác để xem lịch sử.':'Ghi buổi đầu ở mục Tập luyện.')):d.exercises.map(e=>progressRow(e)).join('')+'<p class="an-hint">Chạm vào bài tập để xem biểu đồ và từng set.</p>')+(missing.length&&d.exercises.length?disclosure('Chưa có dữ liệu ('+missing.length+' bài)',missing.map(id=>'<div class="an-line">'+h(LIB[id]?.name||id)+'</div>').join('')):'')+'</div>';
}
function overview(d,rows){
 const s=d.summary,c=d.consistency,prev=d.previous,w=d.weight;
 const start=GymAnalytics.shift(d.today,-((new Date(d.today+'T00:00:00Z').getUTCDay()+6)%7)),week=rows.filter(w=>w.date>=start);
 const planStatus=Object.keys(PLANS).map(id=>{const ws=week.filter(w=>w.planId===id),last=ws.at(-1);return '<div class="an-plan '+(last?'an-plan-done':'')+'"><b>'+h(id)+(last?' ✓':'')+'</b><small>'+h(last?humanDay(last.date).slice(0,5):'Chưa tập')+'</small></div>';}).join('');
 const hero=panel('Tuần này','<div class="an-week"><div><strong>'+h(c.count+'/'+c.goal)+'</strong><small>ngày tập</small></div><div class="an-plans">'+planStatus+'</div></div><p class="an-muted">'+h(c.count>=c.goal?'Đã đạt mục tiêu · '+c.streak+' tuần liên tiếp':c.goal+' ngày tập/tuần · '+c.streak+' tuần liên tiếp')+'</p>','an-hero');
 const stat=(value,label)=>'<div><strong>'+h(value)+'</strong><small>'+h(label)+'</small></div>';
 const coverage=d.previousCovered?('Kỳ trước: '+n(prev?.sessions)+' buổi ('+signed(s.sessions-prev.sessions)+') · '+n(prev?.sets)+' set ('+signed(s.sets-prev.sets)+')'):'Kỳ trước chưa đủ lịch sử';
 const stats=panel('', '<div class="an-overview">'+stat(n(s.sessions),'Buổi tập')+stat(n(s.sets),'Working set')+stat(time(s.minutes),'Thời gian tập')+stat(n(d.prs.length),'LƯỢT PR THEO BÀI')+'</div>','an-stats');
 const statsExtra='<div class="an-stats-extra">'+disclosure('Chi tiết thống kê','<p class="an-muted">'+h(prev?coverage:'Tổng toàn bộ lịch sử')+'</p><p class="an-muted">'+h(s.avg==null?'Chưa có dữ liệu thời gian':'TB '+s.avg+' phút/buổi')+(s.sessions?' · '+h(s.known+'/'+s.sessions+' buổi có thời gian'):'')+'</p><p class="an-muted">PR: mỗi bài tối đa 1 lần/buổi.</p>')+'</div>';
 // Highlight recent recorded changes, not a rank across incomparable metrics.
 const recent=d.exercises.filter(e=>e.comparison&&(e.comparison.kind==='maxLoad'?e.comparison.delta>0&&e.comparison.toReps>=e.comparison.fromReps:e.comparison.delta>0)).sort((a,b)=>b.items.at(-1).date.localeCompare(a.items.at(-1).date)).slice(0,3);
 const highlights=panel('Tiến bộ gần đây',(recent.length?recent.map(e=>progressRow(e,true)).join(''):empty(d.exercises.some(e=>e.comparison)?'Xem từng bài để theo dõi các lần ghi nhận.': 'Cần ít nhất hai lần ghi để so sánh.'))+'<button type="button" class="an-link" data-an-tab="progress">Xem đầy đủ ›</button>');
 const weight=panel('Cân nặng','<div class="an-weight"><div><strong>'+h(n(w.last))+'<small> kg</small></strong><p class="an-muted">'+h(w.lastDate?humanDay(w.lastDate):'Chưa có lần cân trong kỳ')+'</p><b>'+h(w.delta==null?'Chưa đủ dữ liệu':signed(w.delta)+' kg xu hướng')+'</b><small>'+h(w.rate==null?'':signed(w.rate)+' kg/tuần')+'</small></div><div>'+chart(w.trend,'kg trung bình 7 ngày')+'</div></div>'+disclosure('Xem cách tính','<p class="an-muted">Xu hướng từ các ngày có cân trong 7 ngày trước mỗi điểm. Không phân biệt cơ và mỡ. Thay đổi từ hai điểm trend đầu và cuối trong kỳ; tốc độ chỉ tính nếu cách nhau ít nhất 14 ngày.</p>'));
 const rest=disclosure('Lịch tập & cột mốc',heat(d.activity)+'<div class="an-milestones">'+d.milestones.map(m=>'<span class="'+(m.done?'an-good':'')+'">'+(m.done?'✓ ':'')+h(m.n+' buổi')+'</span>').join('')+'</div><p class="an-muted">'+h('Tổng '+d.lifetime+' buổi có working set đã lưu. '+(period==='all'?'Lịch màu chỉ hiển thị 90 ngày gần nhất.':''))+'</p>')+
 disclosure('Kỷ lục cá nhân',d.prs.length?d.prs.slice(0,8).map(p=>'<div class="an-line"><b>'+h(p.name)+'</b><small>'+h(humanDay(p.date)+' · '+p.description)+'</small></div>').join('')+'<p class="an-muted">So với lịch sử trước mỗi lần tập; lần ghi đầu không tính PR. Tối đa 8 lần gần nhất.</p>':empty('Chưa có PR mới trong kỳ. Những buổi đầu tạo mốc so sánh.'))+
 disclosure('Nhận xét tập luyện',d.insights.length?d.insights.map(i=>'<div class="an-insight"><b class="'+(i.kind==='up'?'an-good':i.kind==='watch'?'an-watch':'')+'">'+h(i.name)+'</b>'+(i.date?'<small> · '+h(humanDay(i.date))+'</small>':'')+'<p>'+h(i.text)+'</p></div>').join('')+'<p class="an-muted">Nhận xét dựa trên các buổi đã lưu gần đây, không đo RIR thực tế, kỹ thuật hoặc hồi phục. Không tự đổi giáo án.</p>':empty('Ghi thêm các buổi tập để tạo đủ dữ liệu so sánh.'));
 return hero+stats+highlights+weight+statsExtra+rest;
}
function dashboard(){
 const cfg=Training.config(S),d=GymAnalytics.build(S,{period,lib:LIB,plans:PLANS,cfg,groupOf:primarySetGroup,countOf:Training.count,groups:Object.keys(SET_GROUPS),suggestIncrease:(id,unit,lastDate)=>{if(LIB[id]?.unit!==unit)return null;const matches=(S.draft?.exercises||[]).filter(e=>e.id===id&&e.unit===unit);if(matches.length>1)return null;const c=S.draft?.trainingSnapshot||cfg,ex=matches[0]||fromCatalog(id,plannedCount(id,selectedPlan(),c)),x=smartSuggestion(ex,c);return x.next!==null&&x.prev?.date===lastDate?smartAdvice(x,c):null}});
 const rows=GymAnalytics.workouts(S?.workouts,d.today);
 return '<div class="an-screen"><header class="an-head"><div class="an-brand">GYM LOG VIETNE <small>'+h(APP_VERSION)+'</small></div><h1>Phân tích</h1></header><nav class="an-tabs" aria-label="Mục phân tích">'+[['overview','Tổng quan'],['progress','Tiến bộ'],['muscle','Nhóm cơ']].map(([v,l])=>button('data-an-tab',v,l,v===tab)).join('')+'</nav>'+(tab!=='muscle'?'<div class="an-chips an-period" role="group" aria-label="Khoảng thời gian">'+[[7,'7 ngày'],[30,'30 ngày'],[90,'90 ngày'],['all','Tất cả']].map(([v,l])=>button('data-an-period',v,l,v===period)).join('')+'</div>':'')+(tab==='muscle'?muscles(d,rows):tab==='progress'?progress(d):overview(d,rows))+'<p class="an-foot">Analytics chỉ đọc dữ liệu trên thiết bị.</p></div>';
}
viewProgress=function(){try{return dashboard();}catch(err){console.error('Analytics:',err);return fallback();}};
function activate(t){
 if(t.hasAttribute('data-an-tab')){tab=t.dataset.anTab;showDetail=false;}
 else if(t.hasAttribute('data-an-period')){const v=t.dataset.anPeriod;period=v==='all'?'all':Number(v);}
 else if(t.hasAttribute('data-an-metric'))metric=t.dataset.anMetric;
 else if(t.hasAttribute('data-an-ex')){tab='progress';selected=t.dataset.anEx;metric='weight';showDetail=true;}
 else if(t.hasAttribute('data-an-back'))showDetail=false;
 else if(t.hasAttribute('data-an-group'))selectedGroup=selectedGroup===t.dataset.anGroup?'':t.dataset.anGroup;
 render();
 if((t.hasAttribute('data-an-tab')||t.hasAttribute('data-an-ex')||t.hasAttribute('data-an-back'))&&typeof scrollTo==='function')scrollTo({top:0,behavior:'instant'});
 if(t.hasAttribute('data-an-group')&&selectedGroup)document.getElementById('an-muscle-detail')?.scrollIntoView({block:'nearest'});
}
root.addEventListener('click',e=>{const t=e.target.closest('[data-an-tab],[data-an-period],[data-an-metric],[data-an-ex],[data-an-back],[data-an-group]');if(!t||ui.tab!=='progress')return;activate(t);});
root.addEventListener('keydown',e=>{if(ui.tab!=='progress'||!['Enter',' '].includes(e.key))return;const t=e.target.closest('g[role="button"][data-an-group]');if(t){e.preventDefault();const group=t.dataset.anGroup;if(!groupNames.some(g=>g[0]===group))return;activate(t);document.querySelector('g[role=button][data-an-group="'+group+'"]')?.focus?.({preventScroll:true});}});
root.addEventListener('change',e=>{if(e.target.id==='an-ex'&&ui.tab==='progress'){selected=e.target.value;metric='weight';showDetail=true;render();}});
if(typeof S!=='undefined'&&S&&ui.tab==='progress')render();
})();
