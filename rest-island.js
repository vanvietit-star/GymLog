/* Optional iPhone Clock handoff. A URL request is not an acknowledgement from iOS. */
(function(w){
 'use strict';
 const modeKey='gymlog-rest-island-mode',deadlineKey='gymlog-rest-island-request';
 let savedMode='off',requested=0;
 function read(key,fallback){try{return w.localStorage.getItem(key)??fallback}catch(_){return fallback}}
 function write(key,value){try{w.localStorage.setItem(key,String(value))}catch(_){}}
 const supported=()=>/iPhone|iPod/i.test(w.navigator.userAgent||'');
 const mode=()=>{const v=read(modeKey,savedMode);return supported()&&['auto','manual'].includes(v)?v:'off'};
 const deadline=()=>Number(read(deadlineKey,requested))||0;
 function remember(v){requested=v;write(deadlineKey,v)}
 const pending=()=>deadline()>Date.now();
 function sync(until,explicit=false){
  if(!supported()||mode()==='off'||!Number.isFinite(until)||until<0)return false;
  const old=deadline(),now=Date.now(),seconds=Math.ceil((until-now)/1000);
  if(until>0&&(seconds<=0||seconds>86400))return false;
  if(until===0&&old<=now){remember(0);return false}
  if(until>0&&!explicit&&(old===until||(mode()==='manual'&&old<=now)))return false;
  const value=until===0?0:seconds;
  try{w.location.href='shortcuts://run-shortcut?name=GymLog%20Rest%20Timer&input=text&text='+encodeURIComponent(String(value));remember(until);return true}catch(_){return false}
 }
 function setMode(next){
  if(!supported()||!['off','manual','auto'].includes(next))return false;
  if(next==='off'&&mode()!=='off'&&pending())sync(0);
  savedMode=next;write(modeKey,next);return true;
 }
 w.RestIsland={supported,mode,pending,sync,setMode};
})(window);
