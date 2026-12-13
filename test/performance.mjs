import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { readdirSync,statSync } from 'node:fs';

const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--enable-unsafe-swiftshader']});
try {
  const page=await browser.newPage({viewport:{width:1440,height:900},serviceWorkers:'block'});
  await page.addInitScript(()=>{
    window.draws=0;
    window.webglFrames=0;
    let previousDraws=0;
    function countSubmittedFrames(){
      if(window.draws!==previousDraws)window.webglFrames++;
      previousDraws=window.draws;
      requestAnimationFrame(countSubmittedFrames);
    }
    requestAnimationFrame(countSubmittedFrames);
    const gl=WebGL2RenderingContext.prototype;
    const draw=gl.drawElements;
    gl.drawElements=function(...args){window.draws++;return draw.apply(this,args)};
    new MutationObserver((_,observer)=>{
      const canvas=document.querySelector('.lens canvas');
      if(canvas&&window.draws){window.readyAt=performance.now();observer.disconnect()}
    }).observe(document,{subtree:true,childList:true,attributes:true});
    sessionStorage.setItem('pca-intro','1');
  });
  await page.goto('http://127.0.0.1:'+(process.env.PORT||'4173'));
  await page.waitForFunction(()=>window.readyAt);
  const stats=await page.evaluate(()=>{
    const gl=document.querySelector('.lens canvas').getContext('webgl2');
    const ext=gl.getExtension('WEBGL_debug_renderer_info');
    return {gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unspecified',
      firstModelMs:Math.round(window.readyAt),bytes:performance.getEntries().filter(e=>['resource','navigation'].includes(e.entryType)).reduce((a,r)=>a+r.encodedBodySize,0)};
  });
  console.log(stats);
  assert(stats.bytes<3*1024*1024);
  const files=readdirSync('dist/assets');
  assert(!files.some(n=>n.endsWith('.map')));
  assert(files.every(n=>statSync('dist/assets/'+n).size<3*1024*1024));
  await page.getByRole('button',{name:'自由探索'}).click();
  await page.evaluate(()=>window.scrollTo({top:document.body.scrollHeight,behavior:'instant'}));
  await page.waitForTimeout(800);
  const before=await page.evaluate(()=>window.draws);
  await page.waitForTimeout(500);
  const after=await page.evaluate(()=>window.draws);
  console.log({offscreenDrawCalls:after-before});
  assert.equal(after,before);
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
  await page.waitForFunction(count=>window.draws>count,before);
  for(const theme of ['孔版纸感','微观剧场']){
    if(theme==='微观剧场')await page.getByRole('button',{name:/主题：/}).click();
    for(const quality of ['影院','均衡','省电']){
      await page.getByRole('button',{name:'显示设置'}).click();
      await page.getByRole('radio',{name:quality,exact:true}).click();
      await page.keyboard.press('Escape');
      await page.waitForTimeout(850);
      const fps=await page.evaluate(()=>new Promise(resolve=>{
        const initial=window.webglFrames;
        const start=performance.now();
        function update(t){
          if(t-start>2000)resolve((window.webglFrames-initial)*1000/(t-start));
          else requestAnimationFrame(update);
        }
        requestAnimationFrame(update);
      }));
      console.log(theme,quality,fps.toFixed(1),'WebGL fps');
      assert(fps>0);
    }
  }
}finally{await browser.close()}
