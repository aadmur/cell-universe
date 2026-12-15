import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:1100,height:750},reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|Shader Error|构建失败/.test(m.text()))errors.push(m.text())});
  await page.goto('http://127.0.0.1:'+(process.env.PORT||'4183')+'/');
  await page.getByRole('button',{name:'自由探索'}).click();
  await page.waitForTimeout(750);
  const results=await page.evaluate(async()=>{
    const screen=document.querySelector('.lens canvas');
    const range=document.querySelector('.lens-depth input');
    const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;
    const canvas=document.createElement('canvas');
    canvas.width=120;canvas.height=90;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    const frame=()=>new Promise(accept=>requestAnimationFrame(accept));
    const samples=[];
    for(const center of [.58,2.22,3.97,4.93,6.12,7.16]){
      for(let i=-4;i<=4;i++){
        const d=(center+i*.06).toFixed(2);
        set.call(range,d);
        range.dispatchEvent(new Event('input',{bubbles:true}));
        await frame();await frame();
        ctx.drawImage(screen,0,0,120,90);
        const data=ctx.getImageData(0,0,120,90).data;
        let occupied=0,light=0;
        for(let j=0;j<data.length;j+=4){
          if(Math.abs(data[j]-250)+Math.abs(data[j+1]-244)+Math.abs(data[j+2]-232)>75)occupied++;
          light+=data[j+1];
        }
        samples.push({d,occupied,light:Math.round(light/10800)});
      }
    }
    return samples;
  });
  console.log('Handoffs:',results.length,'min coverage',Math.min(...results.map(s=>s.occupied)),'of 10800; min brightness',Math.min(...results.map(s=>s.light)));
  console.log('Lowest samples',results.sort((a,b)=>a.occupied-b.occupied).slice(0,4));
  assert(results.every(r=>r.occupied>50&&r.light>12));
  assert.deepEqual(errors,[]);
}finally{await browser.close()}

