const {chromium}=require('playwright'),path=require('path');
(async()=>{const b=await chromium.launch(); let bad=0;
for(const [w,sc] of [[390,'light'],[1100,'dark'],[320,'light']]){
 const ctx=await b.newContext({viewport:{width:w,height:900},colorScheme:sc,deviceScaleFactor:1}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.route('**/*',r=>/^(file|data):/.test(r.request().url())?r.continue():r.abort());
 await p.goto('file://'+path.resolve(__dirname,'../dist/index.html')+'#cars'); await p.waitForTimeout(400);
 const info=await p.evaluate(()=>({dots:document.querySelectorAll('#tr-svg .tr-dot').length,ov:document.documentElement.scrollWidth>innerWidth+1,trend:document.getElementById('tr-trend').textContent,svgw:document.getElementById('tr-svg').getAttribute('width')}));
 console.log(w,sc,JSON.stringify(info));
 if(info.ov||errs.length||info.dots<40) bad++;
 for(const v of ['pm','pp','wm']){ await p.click('[data-trv="'+v+'"]'); await p.waitForTimeout(100); console.log('  ',v,await p.textContent('#tr-trend'));
   if(w===1100||v==='pm'&&w===390) await (await p.$('#cars-map')).screenshot({path:`../shots/map-${v}-${w}.png`}); }
 await p.click('[data-trv="pm"]'); await p.focus('#tr-svg .tr-dot[data-id="nexon"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(100);
 console.log('  selected:',(await p.textContent('#tr-sel')).replace(/\s+/g,' ').slice(0,160));
 await (await p.$('#cars-map')).screenshot({path:`../shots/map-sel-${w}.png`});
 await p.click('[data-trgo="nexon"]'); await p.waitForTimeout(500); console.log('  open card count:',await p.$$eval('#x-out .car',e=>e.length),'q=',await p.inputValue('#x-q'));
 console.log('  errors',errs.length); await ctx.close();}
console.log(bad?'FAIL':'MAP QA: pass'); await b.close()})();
