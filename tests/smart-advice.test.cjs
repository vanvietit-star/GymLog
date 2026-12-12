'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function run(training,app){
 const prefix=app.slice(0,app.indexOf("$('#app').addEventListener('input'"));
 const api=new Function(training+'\n'+prefix+'\nreturn {smartSuggestion,smartPrevious,recommendation,smartFillNew,fromCatalog,setState:s=>S=s};')();
 const ex=api.fromCatalog('biceps',2),today='2000-01-02',record=w=>({...ex,targetWorking:2,sets:[{w,r:15,d:true,kind:'working'},{w,r:15,d:true,kind:'working'}]});
 const state={workouts:[{id:'one',date:today,exercises:[record(7.5)]}],settings:{training:{enabled:false},weightSteps:{biceps:1}},draft:null};api.setState(state);
 assert.equal(api.smartSuggestion(ex).next,null);assert.ok(api.recommendation(ex).includes('vượt 10%'));
 state.settings.weightSteps.biceps=.5;assert.equal(api.smartSuggestion(ex).next,8);assert.ok(api.recommendation(ex).includes('8 kg'));
 state.settings.training={enabled:true,phase:1,level:12};assert.equal(api.smartSuggestion(ex).next,null);assert.ok(api.recommendation(ex).includes('Phase 1'));
 state.settings.training.enabled=false;state.workouts.push({id:'two',date:'2000-01-03',exercises:[record(8),record(9)]});assert.equal(api.smartPrevious(ex),null);assert.ok(api.smartFillNew(api.fromCatalog('biceps',2)).sets.every(s=>s.w===''));
 return 8;
}
if(require.main===module){const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');console.log(run(read('training.js'),read('app.js'))+' shared advice checks passed')}
module.exports=run;
