/* Settings navigation regression using actual dual-mode controller with minimal DOM stubs. */
function runSettingsTest(source,assert,release){
 const harness=`
 const root={innerHTML:'',dataset:{},addEventListener(){}},nav={hidden:false,innerHTML:''};
 const nodes={'#app':root,'#bottom-nav':nav};
 const $=s=>nodes[s]||null,document={body:{dataset:{}}},navigator={};
 const ehtml=String,b=(a,t,c,x='')=>'<button data-action="'+a+'" '+x+'>'+t+'</button>';
 let S={draft:{id:'draft1'},workouts:[],shooting:[],weights:[]},ui={tab:'menu',working:false};
 let render=()=>{},act=async()=>{},switchTab=t=>{ui.tab=t;render()},viewShoot=()=>'',selectedShots=()=>[],drawTimer=()=>{};
 const refreshPhotoURLs=()=>{},renderBanner=()=>{},scrollTo=()=>{};
 `;
 const tail=`
 return {screen:()=>root.innerHTML,click:a=>act({dataset:{action:a}}),tab:()=>ui.tab,draft:()=>S.draft.id,render:()=>render(),nav:()=>nav.hidden};
 `;
 const app=new Function(harness+release+'\n'+source+tail)();
 let count=0;const check=(v,m)=>{assert(v,m);count++};
 return (async()=>{
 check(!app.screen().includes('class="card v11-settings"'),'home must not contain settings');
 check(app.screen().includes('data-action="v11-gym"')&&app.screen().includes('data-action="v11-shoot"'),'both doors');
 check(app.screen().includes('data-action="v11-settings"'),'settings button');
 await app.click('v11-settings');
 check(app.screen().includes('class="card v11-settings"'),'settings opens');
 check(!app.screen().includes('data-action="v11-gym"'),'settings has no doors');
 check(app.screen().includes('export-zip')&&app.screen().includes('import-backup')&&app.screen().includes('v11-check'),'backup and offline controls preserved');
 app.render();check(app.screen().includes('class="card v11-settings"'),'render keeps settings open');
 await app.click('v11-settings-back');check(!app.screen().includes('class="card v11-settings"')&&app.screen().includes('data-action="v11-gym"'),'back restores menu');
 check(app.draft()==='draft1'&&app.nav(),'draft and nav preserved');
 return count;
 })();
}
if(typeof module!=='undefined'&&module.exports){const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');runSettingsTest(fs.readFileSync(path.join(__dirname,'../dual-v11.js'),'utf8'),assert.ok,fs.readFileSync(path.join(__dirname,'../release.js'),'utf8')).then(n=>console.log('Settings navigation checks:',n)).catch(e=>{console.error(e);process.exitCode=1});}
