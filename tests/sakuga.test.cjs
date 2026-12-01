/* Sakuga visual-policy regression tests. No DOM/browser claims. */
function run(policy,assert){
 let n=0;const check=(v,m)=>{assert(v,m);n++};
 check(policy.mode(null)==='overdrive','default overdrive');
 check(policy.mode('bogus')==='overdrive','invalid mode fallback');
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
 const v=policy.summary({duration:12,exercises:[{sets:[{d:true,w:100,r:5,kind:'warmup'},{d:true,w:10,r:8},{d:false,w:30,r:9}]}]});
 check(v.sets===1&&v.volume===80&&v.minutes===12,'victory counts working sets only');
 return n;
}
if(typeof module!=='undefined'&&module.exports){const assert=require('node:assert/strict');console.log('Sakuga policy checks:',run(require('../sakuga.js'),assert.ok));}
