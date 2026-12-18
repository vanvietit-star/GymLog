'use strict';
const {webkit}=require('playwright');
const fs=require('node:fs/promises'),http=require('node:http'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
const server=http.createServer(async(req,res)=>{try{
 const u=new URL(req.url,'http://127.0.0.1');
 const f=path.resolve(root,decodeURIComponent(u.pathname.replace(/^\/GymLog\/?/,''))||'index.html');
 if(!f.startsWith(root+path.sep))throw Error('invalid path');
 const body=await fs.readFile(f);
 res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(body);
 }catch(e){res.writeHead(404);res.end('Not found')}});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await webkit.launch({headless:true});
 try {
 const context=await browser.newContext({viewport:{width:440,height:956},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:'vi-VN',timezoneId:'Europe/Berlin',colorScheme:'dark'});
 const page=await context.newPage();page.on('pageerror',e=>console.error('PAGE ERROR',e.message));
 await page.goto('http://127.0.0.1:'+server.address().port+'/GymLog/');
 await page.waitForFunction(()=>typeof S!=='undefined'&&S&&document.querySelector('[data-action=v11-gym]'));
 await fs.mkdir('screenshots',{recursive:true});
 async function shot(n){await page.evaluate(()=>window.scrollTo(0,0));await page.waitForTimeout(700);const buf=await page.screenshot({path:'screenshots/'+n+'.jpg',type:'jpeg',quality:85,scale:'css'});const b64=buf.toString('base64');for(let i=0;i<b64.length;i+=4096)console.log('SCREEN '+n+' '+(i/4096)+' '+b64.slice(i,i+4096)); console.log('SCREEN_END '+n+' '+buf.length);}
 await shot('01-menu');
 await page.locator('[data-action=v11-gym]').click();
 await page.locator('[data-action=start-workout]').waitFor();
 await shot('02-home');
 await page.locator('[data-action=start-workout]').click();
 await page.locator('.carbon-workout-head').waitFor();
 await page.evaluate(async()=>{S.draft.startedAt=Date.now()-23*60000;const values={'chest-machine':[25,10],'lat-pulldown':[30,10],'leg-press':[50,12],'lateral-raise':[6,12],'triceps':[10,12],'biceps':[6,12]};for(const e of S.draft.exercises){const value=values[e.id]||[10,12];for(const s of e.sets){s.w=value[0];s.r=value[1];s.d=false}}render()});
 await shot('03-chest-press');
 const index=await page.evaluate(()=>S.draft.exercises.findIndex(e=>e.id==='biceps'));
 if(index<0)throw Error('Biceps missing');
 await page.locator('[data-ui=focus][data-index="'+index+'"]').click();
 await shot('04-biceps');
 await context.close();
 }finally{await browser.close();server.close();server.closeAllConnections();}
})().catch(e=>{console.error(e);process.exitCode=1;server.close();server.closeAllConnections()});
