'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function run(storage){
 const api=new Function('TextEncoder','TextDecoder',storage+'\nreturn Storage;')(TextEncoder,TextDecoder);
 const state=api.fresh(),w={id:'w',date:'2026-01-01',exercises:[{id:'ex',name:'Exercise',sets:[{w:12.5,r:10,d:true}]}]};
 assert.deepEqual(api.validateState({...state,workouts:[w]}).workouts,[w]);
 for(const x of [{...state,workouts:[null]},{...state,workouts:[w,w]},{...state,workouts:[{...w,date:'2026-02-31'}]},{...state,workouts:[{...w,exercises:'broken'}]},{...state,draft:'broken'},{...state,draft:{id:'draft',startedAt:1,exercises:[]}},{...state,settings:'broken'},{...state,shooting:[{id:'s',date:w.date,n:10,pts:5,photoIds:'bad'}]},{...state,workouts:[{...w,exercises:Array(10000).fill(w.exercises[0])}]}])assert.throws(()=>api.validateState(x),/Backup không hợp lệ/);
 assert.equal(api.validateState({...state,draft:{id:'draft',startedAt:1,exercises:[{id:'ex',name:'Exercise',sets:[{w:'12,',r:'',d:false}]}]}}).draft.exercises[0].sets[0].w,'12,');
 return 11;
}
if(require.main===module)console.log(run(fs.readFileSync(path.join(__dirname,'../storage.js'),'utf8'))+' import validation checks passed');
module.exports=run;
