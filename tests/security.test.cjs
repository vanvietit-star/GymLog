'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function run(training,app){
 const prefix=app.slice(0,app.indexOf("$('#app').addEventListener('input'"));
 const api=new Function(training+'\n'+prefix+'\nreturn {humanDay,viewHistory,setState:s=>S=s};')();
 assert.equal(api.humanDay('2024-02-29'),'29/02/2024');
 for(const x of ['2026-02-31','2026-13-01','<b data-test="marker">test</b>',123,null,{},''])assert.equal(api.humanDay(x),'—');
 const marker='<b data-test="marker">test</b>';
 api.setState({workouts:[{id:'sample',date:marker,planName:'Test',duration:20,exercises:[]}],settings:{},weights:[],shooting:[],draft:null});
 assert.ok(!api.viewHistory().includes(marker),'no raw HTML from invalid dates');
 return 9;
}
if(require.main===module){const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');console.log(run(read('training.js'),read('release.js')+'\n'+read('app.js'))+' security checks passed')}
module.exports=run;
