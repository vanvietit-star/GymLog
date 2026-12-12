/* Local-only personal exercise clips; never touches gym-log-v10. */
const PersonalVideos=(()=>{
  'use strict';
  const DB='gym-log-videos-v1', MAX_FILE=50*1024*1024, MAX_TOTAL=500*1024*1024;
  const validId=id=>typeof id==='string'&&/^[a-z][a-z0-9-]{0,63}$/.test(id);
  function validate(file){
    if(!file||!Number.isSafeInteger(file.size)||file.size<=0)throw Error('File video trống.');
    if(file.size>MAX_FILE)throw Error('Video vượt 50 MB. Hãy chọn clip ngắn hơn.');
    if(!/\.mp4$/i.test(file.name||'')||!['','video/mp4','application/mp4','application/octet-stream'].includes(file.type||''))throw Error('Chỉ nhận file MP4. Khuyến nghị H.264.');
    return true;
  }
  function fits(rows,id,size){return rows.reduce((n,r)=>n+(r.id===id?0:Number(r.size)||0),0)+size<=MAX_TOTAL;}
  let opening=null;
  function open(){
    if(opening)return opening;
    opening=new Promise((resolve,reject)=>{
      const r=indexedDB.open(DB,1);
      r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains('clips'))d.createObjectStore('clips');if(!d.objectStoreNames.contains('meta'))d.createObjectStore('meta',{keyPath:'id'});};
      r.onsuccess=()=>{const d=r.result;d.onversionchange=()=>{d.close();opening=null};d.onclose=()=>{opening=null};resolve(d)};
      r.onerror=()=>reject(r.error||Error('Không mở được kho video.'));
    }).catch(e=>{opening=null;throw e});
    return opening;
  }
  async function read(store,key){
    const d=await open();
    return new Promise((resolve,reject)=>{
      const tx=d.transaction(store,'readonly'),s=tx.objectStore(store),r=key===undefined?s.getAll():s.get(key);
      r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
      tx.onabort=()=>reject(tx.error||Error('Không đọc được video.'));
    });
  }
  const list=()=>read('meta');
  async function get(id){if(!validId(id))throw Error('Bài tập không hợp lệ.');return read('clips',id);}
  async function save(id,file,duration){
    if(!validId(id))throw Error('Bài tập không hợp lệ.');
    validate(file);
    if(!Number.isFinite(duration)||duration<=0)throw Error('Không đọc được thời lượng video.');
    // Estimate is advisory. Preserve a small origin-wide reserve for the gym database.
    let estimate;try{estimate=await globalThis.navigator?.storage?.estimate?.()}catch(_){}
    if(Number.isFinite(estimate?.quota)&&Number.isFinite(estimate?.usage)&&estimate.quota-estimate.usage<file.size+20*1024*1024)throw Error('Bộ nhớ khả dụng thấp. Giữ dung lượng cho dữ liệu tập luyện; hãy giải phóng bộ nhớ hoặc chọn clip nhỏ hơn.');
    const d=await open(),blob=file.slice(0,file.size,'video/mp4');
    const info={id,name:String(file.name).slice(0,200),size:blob.size,duration,updatedAt:Date.now()};
    return new Promise((resolve,reject)=>{
      const tx=d.transaction(['clips','meta'],'readwrite'),meta=tx.objectStore('meta'),clips=tx.objectStore('clips');
      let reason=null;
      tx.oncomplete=()=>resolve(info);tx.onabort=()=>reject(reason||tx.error||Error('Không lưu được video. Video cũ vẫn được giữ.'));
      const r=meta.getAll();
      r.onsuccess=()=>{try{if(!fits(r.result,id,blob.size)){reason=Error('Kho video vượt 500 MB. Xóa bớt video trước.');tx.abort();return;}clips.put(blob,id);meta.put(info);}catch(e){reason=e;tx.abort();}};
    });
  }
  async function remove(id){
    if(!validId(id))throw Error('Bài tập không hợp lệ.');
    const d=await open();return new Promise((resolve,reject)=>{
      const tx=d.transaction(['clips','meta'],'readwrite');
      tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error||Error('Không xóa được video.'));
      tx.objectStore('clips').delete(id);tx.objectStore('meta').delete(id);
    });
  }
  return Object.freeze({validate,fits,validId,list,get,save,remove,MAX_FILE,MAX_TOTAL});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=PersonalVideos;
