'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),A=require('../analytics.js');
const lib={press:{name:'Chest Press',unit:'kg'},raise:{name:'Lateral Raise',unit:'kg mỗi tay'},curl:{name:'Biceps Curl',unit:'kg'},plank:{name:'Plank',unit:'giây'}};
const plans={A:{ids:['press','raise']},B:{ids:['curl','plank']},C:{ids:['press','raise']}};
const groups={'Ngực':['press'],'Vai giữa':['raise'],'Vai sau':[],'Vai (đẩy)':[],'Xô (kéo dọc)':[],'Lưng (kéo ngang)':[],'Tay trước':['curl'],'Tay sau':[],'Chân / mông':[],'Core':['plank'],'Khác / chưa phân loại':[]};
const groupOf=e=>Object.keys(groups).find(k=>groups[k].includes(e.id))||'Khác / chưa phân loại';
const ex=(id,sets)=>({id,name:lib[id]?.name||id,unit:lib[id]?.unit||'kg',sets:sets.map(([w,r])=>({w,r,d:true,kind:'working'}))});
const w=(id,date,planId,exercises)=>({id,date,planId,duration:30,exercises});
const fixture=()=>({workouts:[w('a','2026-12-01','A',[ex('press',[[20,10]]),ex('raise',[[7.5,15]])]),w('b','2026-12-14','A',[ex('press',[[25,8],[20,10]]),ex('raise',[[8.75,15]])]),w('c','2026-12-16','B',[ex('curl',[[6,10]]),ex('plank',[[0,30]])]),w('d','2026-12-18','C',[ex('press',[[25,8],[20,8]]),ex('raise',[[8.75,15]]),ex('custom <tag>',[[10,8]])])],weights:[{date:'2026-12-01',kg:58},{date:'2026-12-18',kg:59.2}]});
function setup(state=fixture()){
 const handlers={},root={addEventListener:(type,fn)=>handlers[type]=fn};
 const h=x=>String(x??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
 const ctx={document:{querySelector:()=>root,getElementById:()=>null},viewProgress:()=>'<fallback>',render:()=>{},S:state,GymAnalytics:{...A,build:(s,o)=>A.build(s,{...o,now:'2026-12-19'})},APP_VERSION:'test',ui:{tab:'progress'},LIB:lib,PLANS:plans,Training:{config:()=>({enabled:true,phase:1}),count:()=>2},SET_GROUPS:groups,primarySetGroup:groupOf,ehtml:h,fmt:x=>new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2}).format(x),humanDay:x=>x?x.split('-').reverse().join('/'):'—',chart:()=>'<svg class="fake-chart"></svg>',console};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..','analytics-ui.js'),'utf8'),ctx);
 const html=()=>ctx.viewProgress();
 const click=(attr,value='')=>{const key=attr.replace(/^data-/,'').replace(/-([a-z])/g,(_,s)=>s.toUpperCase());handlers.click({target:{closest:()=>({dataset:{[key]:value},hasAttribute:a=>a===attr})}});return html()};
 return {ctx,html,click,change:value=>{handlers.change({target:{id:'an-ex',value}});return html()}};
}
test('overview starts focused, exposes all three tabs, and does not render the exercise list or anatomy',()=>{
 const {html}=setup(),s=html();assert.doesNotMatch(s,/<fallback>/);assert.match(s,/data-an-tab="overview" aria-pressed="true"/);assert.match(s,/data-an-tab="progress"/);assert.match(s,/data-an-tab="muscle"/);assert.match(s,/Tuần này/);assert.match(s,/LƯỢT PR THEO BÀI/);assert.match(s,/Cân nặng/);assert.doesNotMatch(s,/id="an-muscle-map"|id="an-detail"|id="an-progress-list"/);
});
test('progress list compares top load and reps without confusing load change with 1RM, opens detail and returns',()=>{
 const {html,click,change}=setup(),list=click('data-an-tab','progress');assert.match(list,/id="an-progress-list"/);assert.match(list,/Tạ cao nhất 7,5 → 8,75 kg mỗi tay/);assert.match(list,/Mức tạ/);assert.match(list,/1RM ước tính/);assert.doesNotMatch(list,/id="an-detail"/);
 const raise=JSON.stringify(['raise','kg mỗi tay']),press=JSON.stringify(['press','kg']);let detail=click('data-an-ex',raise);assert.match(detail,/id="an-detail"/);assert.match(detail,/8,75/);assert.match(detail,/data-an-back/);assert.ok(detail.indexOf('class="fake-chart"')<detail.indexOf('id="an-ex"'),'chart must precede secondary picker');assert.doesNotMatch(detail,/id="an-progress-list"/);
 detail=change(press);assert.match(detail,/Chest Press/);assert.match(click('data-an-metric','volume'),/data-an-metric="volume" aria-pressed="true"/);assert.match(click('data-an-back'),/id="an-progress-list"/);assert.doesNotMatch(html(),/id="an-detail"/);
});
test('muscle infographic uses recorded primary set counts, combined categories, fixed 7 days and per-exercise detail',()=>{
 const state=fixture(),before=JSON.stringify(state),{click}=setup(state);let s=click('data-an-tab','muscle');assert.match(s,/id="an-muscle-map"/);assert.match(s,/Nhóm cơ · 7 ngày/);assert.match(s,/Đủ vòng A\/B\/C/);assert.doesNotMatch(s,/data-an-period=/);assert.match(s,/data-an-group="chest"[^>]*aria-label="Ngực: 4 \/ 4 set"/);assert.match(s,/data-an-group="shoulder"[^>]*aria-label="Vai: 2 \/ 4 set"/);assert.match(s,/data-an-group="core"/);assert.match(s,/Khác \/ chưa phân loại/);assert.match(s,/data-an-group="other"/);
 s=click('data-an-group','shoulder');assert.match(s,/id="an-muscle-detail"/);assert.match(s,/Vai giữa/);assert.match(s,/Lateral Raise/);assert.match(s,/2 set/);s=click('data-an-group','other');assert.match(s,/custom &lt;tag&gt;/);assert.doesNotMatch(s,/custom <tag>/);assert.equal(JSON.stringify(state),before);
});
test('empty and partial data never show a fictitious muscle target comparison or positive progress',()=>{
 const {click}=setup({workouts:[],weights:[]});assert.match(click('data-an-tab','progress'),/Chưa có bài tập trong kỳ/);let s=click('data-an-tab','muscle');assert.match(s,/Chưa đủ dữ liệu A\/B\/C/);assert.match(s,/aria-label="Ngực: 0 set"/);assert.doesNotMatch(s,/Ngực: 0 \/ 4 set/);assert.match(click('data-an-group','chest'),/Chưa có working set/);
});
