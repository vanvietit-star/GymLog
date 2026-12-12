/* Personal clips, no network requests and no writes to the main app state. */
(()=>{
  'use strict';
  const body=document.querySelector('#modal-body'),dialog=document.querySelector('#modal');
  if(!body||!dialog)return;
  const store=PersonalVideos,panels=new Map(),busy=new Set();
  const mb=n=>(n/1048576).toFixed(1)+' MB';
  const backupWarning="Video cá nhân KHÔNG nằm trong backup ZIP/JSON. Xóa dữ liệu website sẽ xóa video đã lưu; backup không chuyển video sang máy mới. Giữ file MP4 gốc trong Files/iCloud.";
  function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
  function button(text,fn){const b=el('button','btn-small btn-ghost',text);b.type='button';b.addEventListener('click',fn);return b;}
  function release(p){if(p.video){p.video.pause();p.video.removeAttribute('src');p.video.load();p.video=null;}if(p.url){URL.revokeObjectURL(p.url);p.url=null;}}
  function alive(node,p){return panels.get(node)===p&&node.isConnected&&!dialog.hidden;}
  function probe(file){
    return new Promise((resolve,reject)=>{
      const video=document.createElement('video'),url=URL.createObjectURL(file);
      let done=false;const finish=(err,d)=>{if(done)return;done=true;clearTimeout(timer);video.onloadedmetadata=null;video.onerror=null;video.removeAttribute('src');video.load();URL.revokeObjectURL(url);err?reject(err):resolve(d);};
      const timer=setTimeout(()=>finish(Error('Không đọc được video. Thử MP4 H.264.')),10000);
      video.preload='metadata';video.playsInline=true;
      video.onloadedmetadata=()=>{const d=video.duration;finish(!video.videoWidth||!Number.isFinite(d)||d<=0?Error('Video không hợp lệ. Thử MP4 H.264.'):null,d);};
      video.onerror=()=>finish(Error('Không mở được video. Thử MP4 H.264.'));
      video.src=url;
    });
  }
  function message(err){return err?.name==='QuotaExceededError'?'Bộ nhớ không đủ. Video cũ vẫn được giữ.':(err?.message||'Không thao tác được với video.');}
  async function change(id,file,remove=false){
    if(busy.has(id))return;busy.add(id);refresh();
    try{
      if(remove)await store.remove(id);
      else{store.validate(file);const duration=await probe(file);await store.save(id,file,duration);}
      notify(remove?'Đã xóa video cá nhân.':'Đã lưu video trên thiết bị.');
    }catch(err){notify(message(err),true);}
    finally{busy.delete(id);refresh();}
  }
  function actions(node,id,info){
    const row=el('div','private-video-actions'),input=el('input');input.type='file';input.accept='video/mp4,.mp4';input.hidden=true;
    const add=button(info?'Đổi video':'+ Thêm video',()=>input.click());add.disabled=busy.has(id);
    input.addEventListener('change',()=>{const file=input.files?.[0];input.value='';if(file)change(id,file);});
    row.append(add,input);
    if(info){const del=button('Xóa',()=>{if(confirm('Xóa video hướng dẫn này? File gốc trong Files không bị xóa.'))change(id,null,true);});del.disabled=busy.has(id);row.append(del);}
    if(busy.has(id))row.append(el('span','tiny','Đang xử lý…'));
    node.append(row);
  }
  function player(node,p,blob,info){
    const video=el('video','private-video-player');video.controls=true;video.playsInline=true;video.preload='metadata';video.muted=true;
    p.url=URL.createObjectURL(blob);p.video=video;
    video.addEventListener('error',()=>{if(alive(node,p)&&p.video===video){const msg=el('p','hint','Không phát được clip này trên thiết bị. Hãy đổi sang MP4 H.264.');video.after(msg);}}, {once:true});
    video.src=p.url;node.append(video);
    const loop=el('label','private-video-loop'),check=el('input');check.type='checkbox';check.addEventListener('change',()=>{video.loop=check.checked;});loop.append(check,document.createTextNode(' Phát lặp'));node.append(loop);
    node.append(el('p','tiny',info.name+' · '+mb(info.size)+' · Lưu trên thiết bị'));
  }
  async function draw(node,p){
    const token=++p.token;release(p);
    const guide=node.dataset.privateVideoGuide;
    const title=el(guide?'h3':'h2','',guide?'Video cá nhân':'Thư viện video cá nhân');
    node.replaceChildren(title,el('p','tiny','Đang kiểm tra video…'));
    try{
      const rows=await store.list();
      if(!alive(node,p)||token!==p.token)return;
      const byId=new Map(rows.map(r=>[r.id,r]));
      node.replaceChildren(title);
      if(guide){
        if(!Object.prototype.hasOwnProperty.call(LIB,guide))return;
        node.append(el('p','hint',backupWarning));
        const info=byId.get(guide);
        if(info){
          const blob=await store.get(guide);
          if(!alive(node,p)||token!==p.token)return;
          if(blob)player(node,p,blob,info);else node.append(el('p','hint','Không tìm thấy video. Hãy nhập lại.'));
        }else node.append(el('p','sub','Chưa có video. Thêm MP4 từ Tệp (Files).'));
        actions(node,guide,info);
      }else{
        const ids=Object.keys(LIB);
        node.append(el('p','sub',ids.filter(id=>byId.has(id)).length+'/'+ids.length+' bài có video · '+mb(rows.reduce((n,r)=>n+r.size,0))+' / 500 MB'));
        node.append(el('p','hint',''+backupWarning+' MP4 H.264, tối đa 50 MB mỗi bài.'));
        for(const id of ids){
          const item=el('div','private-video-item'),info=byId.get(id);
          item.append(el('strong','',LIB[id].name),el('p','tiny',info?info.name+' · '+mb(info.size):'Chưa có video'));
          actions(item,id,info);node.append(item);
        }
      }
    }catch(err){
      if(alive(node,p)&&token===p.token){node.replaceChildren(title,el('p','hint',message(err)),button('Thử lại',()=>draw(node,p)));}
    }
  }
  function refresh(){for(const [node,p] of panels)if(alive(node,p))draw(node,p);}
  function sync(){
    for(const [node,p] of panels)if(!node.isConnected||dialog.hidden){release(p);panels.delete(node);}
    if(dialog.hidden)return;
    for(const node of body.querySelectorAll('[data-private-video-guide],[data-private-video-library]')){
      if(!panels.has(node)){const p={token:0,video:null,url:null};panels.set(node,p);draw(node,p);}
    }
  }
  new MutationObserver(sync).observe(body,{childList:true,subtree:true});
  new MutationObserver(sync).observe(dialog,{attributes:true,attributeFilter:['hidden']});
  document.addEventListener('click',e=>{
    if(!e.target.closest?.('[data-private-video-open]'))return;
    modal('<div class="card-row"><h2>Video hướng dẫn</h2>'+b('close-modal','✕','btn-small btn-ghost','aria-label="Đóng video"')+'</div><section data-private-video-library></section>','private-videos');
  });
  const pause=()=>{for(const p of panels.values())p.video?.pause();};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  addEventListener('pagehide',pause);
  sync();
})();
