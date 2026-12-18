import {expect, test} from '@playwright/test';

test('首幕尚未缓冲时切换清晰度仍会播放并进入下一幕',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('pca-app',
    JSON.stringify({state:{quality:'balanced'},version:0})));
  let release!:()=>void;
  const gate=new Promise<void>(resolve=>{release=resolve});
  await page.route('**/prologue/1.mp4',async route=>{
    await gate;
    await route.continue();
  });
  await page.goto('/theater/chloroplast');
  const movie=page.locator('.reel video');
  try {
    const first=page.waitForRequest('**/prologue/1.mp4');
    await page.getByRole('button',{name:'播放序章'}).click();
    await first;
    await expect(movie).toHaveJSProperty('readyState',0);
    await page.getByRole('button',{name:'HD',exact:true}).click();
    await expect(movie).toHaveAttribute('src','/prologue/1-small.mp4');
  } finally { release() }
  await expect(movie).toHaveJSProperty('readyState',4);
  await expect(movie).toHaveJSProperty('paused',false);
  await movie.evaluate((v:HTMLVideoElement)=>{v.currentTime=v.duration-.18});
  await expect(movie).toHaveAttribute('src','/prologue/2-small.mp4');
});
