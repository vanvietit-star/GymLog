'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const ui=read('ui-v2.js'),app=read('app.js'),css=read('carbon.css'),sw=read('sw.js');
const ids=JSON.parse(ui.match(/const PIXEL_IDS=new Set\((\[[^\]]+\])\);/)[1]);
const plans=app.match(/const PLANS=(.*);/)[1];
const active=[...new Set(new Function('return '+plans)().A.ids.concat(new Function('return '+plans)().B.ids,new Function('return '+plans)().C.ids))].sort();
assert.deepEqual([...ids].sort(),active,'every active plan exercise has one sprite');
const fn=new Function(ui.match(/const PIXEL_IDS=.*?\nfunction pixelScene\(id,workingSets=\[\]\)\{.*?\}\n/s)[0]+';return pixelScene')();
for(const id of ids){
 const file=path.join(root,'pixel',id+'.webp'),bytes=fs.readFileSync(file);
 assert.equal(bytes.subarray(0,4).toString(),'RIFF');assert.equal(bytes.subarray(8,12).toString(),'WEBP');
 assert.ok(bytes.includes(Buffer.from('VP8L')),'lossless sprite strip');
 assert.ok(!bytes.includes(Buffer.from('ANIM')),'static atlas; animation controlled by CSS');
 assert.ok(sw.includes("'./pixel/"+id+".webp'"),'offline asset');
 assert.ok(fn(id).includes('data-pixel="'+id+'"'));
}
// The sprite's completed state is distinct from its repeating exercise frames.
assert.match(fn('biceps',[{d:true},{d:true}]),/data-pixel-complete="true"/,'all working sets logged');
assert.match(fn('biceps',[{d:true},{d:false}]),/data-pixel-complete="false"/,'one working set is not all');
assert.match(fn('biceps',[]),/data-pixel-complete="false"/,'no working sets must not celebrate');
assert.equal(fn('plank'),'');assert.equal(fn('../untrusted" x="x'),'');
assert.ok(css.includes('@media(prefers-reduced-motion:reduce){.pixel-scene{animation:none!important}}'));
assert.ok(css.includes('body[data-sakuga=off] .pixel-scene'));
assert.ok(css.includes('env(safe-area-inset-top)'));
console.log('Pixel: all '+ids.length+' plan exercises, local CSS sprite assets, safe ID fallback, motion policy verified');
