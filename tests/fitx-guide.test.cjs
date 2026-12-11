'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function run(training,app,guide,baseline){
 const prefix=app.slice(0,app.indexOf("$('#app').addEventListener('input'"));
 function harness(source){return new Function("document","matchMedia","addEventListener","requestAnimationFrame",training+"\n"+prefix+"\nlet markup='';modal=(html,type)=>{if(type!=='guide')throw Error('wrong modal');markup=html;};S={workouts:[],shooting:[],weights:[],settings:{training:{enabled:true,phase:1,level:12}},draft:null};\n"+source+"\nreturn {ids:Object.keys(LIB),open:id=>{showGuide(id);return markup},setDraft:d=>S.draft=d};")({addEventListener(){},querySelectorAll(){return[]}},()=>({matches:true}),()=>{},()=>{});}
 const api=harness(guide),old=baseline?harness(baseline):null,ids=['chest-machine','lat-pulldown','leg-press','triceps','cable-row','pec-deck','rear-delt'];
 let n=0;const check=(v,m)=>{assert.ok(v,m);n++};
 check(api.ids.length===24,'24 catalog exercises');
 for(const id of api.ids){const out=api.open(id),updated=ids.includes(id);
 check(out.includes('data-private-video-guide="'+id+'"'),'video hook '+id);
 check(out.includes('Đóng hướng dẫn')&&out.includes('guide3-stats')&&out.includes('guide3-anatomy'),'guide essentials '+id);
 check(out.includes('fitx-machine-art')===updated,'scope '+id);
 if(updated){check(out.includes('Chuẩn bị & chỉnh máy')&&out.includes('Hít thở')&&out.includes('Lỗi thường gặp'),'new content '+id);
 check(out.includes('Hình nhận diện minh họa')&&out.includes('không phải ảnh chụp'),'reference label '+id);
 check(!out.includes('src="./guides/'+id+'.svg"'),'no mismatched old illustration '+id);
 check(out.includes('https://')&&out.includes('rel="noopener noreferrer"'),'online source '+id);
 check(!/<(?:img|iframe|video)[^>]+src="https?:/.test(out),'no automatic third-party request '+id);
 }else if(old)check(out===old.open(id),'unchanged rendered guide '+id);
 }
 check(api.open('lat-pulldown').includes('thanh dài'),'confirmed cable variant');
 check(api.open('leg-press').includes('Sitzende Beinpresse'),'seated variant');
 check(api.open('rear-delt').includes('Ngực tựa đệm')&&api.open('pec-deck').includes('Lưng tựa đệm'),'fly orientation');
 return n;
}
if(require.main===module){const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');console.log(run(read('training.js'),read('app.js'),read('guide-v3.js'))+' FitX guide checks passed');}
module.exports=run;
