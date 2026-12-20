/* Sakuga visual-policy regression tests. No DOM/browser claims. */
function run(policy,assert){
 let n=0;const check=(v,m)=>{assert(v,m);n++};
 check(policy.mode(null)==='balanced','default balanced');
 check(policy.mode('bogus')==='balanced','invalid mode fallback');
 for(const m of ['off','light','balanced','overdrive'])check(policy.mode(m)===m,'valid mode '+m);
 check(!policy.enabled('off',false,false),'off suppresses motion');
 check(!policy.enabled('overdrive',true,false),'OS reduced motion wins');
 check(!policy.enabled('overdrive',false,true),'hidden page suppresses motion');
 check(policy.enabled('light',false,false),'light enabled');
 check(!policy.complete([{d:true,kind:'warmup'},{d:false}]),'warmup does not finish exercise');
 check(!policy.complete([]),'empty exercise not completed');
 check(policy.complete([{d:false,kind:'warmup'},{d:true},{d:true}]),'all working sets done');
 check(!policy.expired(1000,0,999),'manual stop before deadline');
 check(policy.expired(1000,0,1000),'natural expiry');
 check(!policy.expired(0,0,1000),'no duplicate expiry');
 check(!policy.expired(1000,1500,1000),'timer adjustment not expiry');
 check(typeof policy.spriteMotion==='function','sprite sequence helper');
 const exercise=policy.spriteMotion('exercise-clear'),workout=policy.spriteMotion('workout-clear');
 check(exercise.duration===1950,'exercise clear duration from supplied manifest');
 check(JSON.stringify(exercise.frames.map(f=>[Math.round(f.offset*exercise.duration),f.backgroundPosition]))===JSON.stringify([[0,'0% 0%'],[200,'50% 0%'],[450,'0% 0%'],[570,'100% 0%'],[1350,'0% 0%'],[1950,'0% 0%']]),'exercise clear exact frame timeline');
 check(workout.duration===2240,'workout clear duration from supplied manifest');
 check(JSON.stringify(workout.frames.map(f=>[Math.round(f.offset*workout.duration),f.backgroundPosition]))===JSON.stringify([[0,'0% 0%'],[250,'50% 0%'],[690,'100% 0%'],[2240,'100% 0%']]),'workout clear exact frame timeline');
 check([...exercise.frames,...workout.frames].every(f=>f.easing==='steps(1, end)'),'never interpolate between sprite frames');
 const v=policy.summary({duration:12,exercises:[{sets:[{d:true,w:100,r:5,kind:'warmup'},{d:true,w:10,r:8},{d:false,w:30,r:9}]}]});
 check(v.sets===1&&v.volume===80&&v.minutes===12,'victory counts working sets only');
 return n;
}
if(typeof module!=='undefined'&&module.exports){const assert=require('node:assert/strict');console.log('Sakuga policy checks:',run(require('../sakuga.js'),assert.ok));}
