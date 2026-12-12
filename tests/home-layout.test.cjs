/* Static scope, viewport and version contract; browser geometry requires a separate browser test. */
function runHomeLayoutTest(js,css,html,sw,assert){
 let n=0;const c=(v,m)=>{assert(v,m);n++};
 const menu=js.split('\n').find(x=>x.startsWith('const modes='));
 c(!!menu,'menu exists');
 c(menu.includes('02 / PRECISION')&&!menu.includes('02 / JOURNAL'),'Precision door');
 c(!menu.includes('PERSONAL TRAINING SYSTEM'),'compact header');
 c(menu.includes('v11-settings')&&menu.includes("door('gym'")&&menu.includes("door('shooting'"),'both doors and settings');
 c(css.includes('#app[data-anime-tab=menu]{display:flex;flex-direction:column;min-height:calc(100vh'),'launcher fills available viewport');
 c(css.includes('100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom)'),'safe-area subtraction');
 c(css.includes('grid-template-rows:repeat(2,minmax(172px,1fr))'),'equal-height rows');
 c(css.includes('aspect-ratio:auto;min-height:172px;max-height:none'),'remove old height cap');
 c(css.includes('orientation:landscape')&&css.includes('grid-template-columns:repeat(2,minmax(0,1fr))'),'landscape fallback');
 c(/Gym Log VIETNE v[0-9.]+<\/title>/.test(html)&&sw.includes("const CACHE='gym-v'+APP_VERSION+':'+self.registration.scope;"),'version and cache format');
 return n;
}
if(typeof module!=='undefined'&&module.exports){const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');console.log('Home layout checks:',runHomeLayoutTest(read('dual-v11.js'),read('dual-v11.css'),read('index.html'),read('sw.js'),assert.ok))}
