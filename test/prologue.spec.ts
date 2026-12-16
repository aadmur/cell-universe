import {expect,test} from '@playwright/test';
import {readFileSync} from 'node:fs';

test('两组 Blender 膜层都携带 2K 图集、Draco 几何与形态键动画', () => {
  const hdr = readFileSync('src/three/theater/interior.hdr');
  expect(hdr.toString('ascii',0,160)).toContain('-Y 1024 +X 2048');
  for (const id of ['chloroplast','mitochondrion']) {
    const bytes = readFileSync('src/three/theater/'+id+'.glb');
    expect(bytes.toString('ascii',0,4)).toEqual('glTF');
    const end = 20 + bytes.readUInt32LE(12);
    const doc = JSON.parse(bytes.toString('utf8',20,end));
    const mesh = doc.meshes[0].primitives[0];
    expect(mesh.extensions.KHR_draco_mesh_compression.attributes).toHaveProperty('TEXCOORD_0');
    expect(mesh.targets[0]).toHaveProperty('POSITION');
    expect(doc.animations[0].channels[0].target.path).toEqual('weights');
    const view = doc.bufferViews[doc.images[0].bufferView];
    const webp = bytes.subarray(end+8+view.byteOffset,end+8+view.byteOffset+view.byteLength);
    expect(webp.toString('ascii',8,12)).toEqual('WEBP');
    const start = webp.indexOf(Buffer.from([0x9d,0x01,0x2a]));
    expect(start).toBeGreaterThan(0);
    expect(webp.readUInt16LE(start+3) & 0x3fff).toBe(2048);
    expect(webp.readUInt16LE(start+5) & 0x3fff).toBe(2048);
  }
});

test('双剧场接入 HDR 和双主题，不预取正片，保留独立操作',async({page})=>{
  const errors:string[]=[];
  const movies:string[]=[];
  page.on('console',m=>{if(m.type()==='error'||/Shader Error|GL_INVALID/.test(m.text()))errors.push(m.text())});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(r.url().endsWith('.mp4'))movies.push(r.url())});
  for(const id of ['chloroplast','mitochondrion']){
    await page.goto('/theater/'+id);
    const stage = page.locator('.theater-stage canvas');
    await expect(stage).toHaveAttribute('data-envelope','draco-hdr',{timeout:30000});
    await page.locator('.reel__skip').click();
    await expect(page.locator('#theater-stage button').first()).toBeFocused();
    await stage.focus();
    await stage.press('ArrowRight');
    await page.getByRole('button',{name:/主题：/}).filter({visible:true}).first().click();
    await page.waitForTimeout(800);
    await expect(stage).toHaveAttribute('data-envelope','draco-hdr');
    expect(movies).toHaveLength(0);
  }
  expect(errors).toEqual([]);
});

for(const width of [1440,390,375]) test('序章选幕、清晰度与舞台交接 '+width,async({page})=>{
  await page.setViewportSize({width,height:width===1440?900:844});
  await page.goto('/theater/chloroplast');
  await expect(page.locator('.reel__chapters button')).toHaveCount(5);
  await page.getByRole('button',{name:'播放序章'}).click();
  const movie=page.locator('.reel video');
  await expect(movie).toBeVisible();
  if(width<500) await expect(movie).toHaveAttribute('src','/prologue/1-small.mp4');
  await page.getByRole('button',{name:'HD',exact:true}).click();
  await expect.poll(()=>movie.evaluate((v:HTMLVideoElement)=>v.videoWidth)).toBe(1280);
  await movie.evaluate((v:HTMLVideoElement)=>{v.currentTime=v.duration-.18});
  await expect(movie).toHaveAttribute('src','/prologue/2-small.mp4');
  await page.getByRole('button',{name:'播放第5幕 ATP 合酶'}).click();
  await expect(movie).toHaveAttribute('src','/prologue/5-small.mp4');
  if(width===1440){
    await expect(movie).toHaveJSProperty('readyState',4);
    await movie.evaluate((v:HTMLVideoElement)=>{v.pause();v.currentTime=2.75});
    await page.getByRole('button',{name:'4K',exact:true}).click();
    await expect.poll(()=>movie.evaluate((v:HTMLVideoElement)=>v.videoWidth)).toBe(3840);
    await expect(movie).toHaveJSProperty('paused',true);
    await expect.poll(()=>movie.evaluate((v:HTMLVideoElement)=>v.currentTime)).toBeCloseTo(2.75,1);
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.locator('.reel__skip').click();
  await expect(movie).toHaveCount(0);
  await expect(page.locator('#theater-stage button').first()).toBeFocused();
  await expect(page.locator('.theater-stage canvas')).toBeVisible();
});

test('首次离线缺少模型时仍可使用原生剖切与结构聚焦',async({page})=>{
  await page.route('**/*.glb',r=>r.abort());
  await page.goto('/theater/mitochondrion');
  await page.getByRole('button',{name:'聚焦外膜'}).click();
  await expect(page.locator('.theater-stage canvas')).toHaveAttribute('data-envelope','procedural');
  await expect(page.locator('.theater-fallback')).toHaveCount(0);
});
test('重访时从本机缓存载入三维资产，离线序章展示各幕图文',async({page,context})=>{
  await page.goto('/');
  await page.waitForFunction(async()=>Boolean((await navigator.serviceWorker.ready).active));
  await page.goto('/theater/chloroplast');
  await expect(page.locator('.theater-stage canvas')).toHaveAttribute('data-envelope','draco-hdr');
  await page.waitForFunction(async()=>(await (await caches.open('theater-assets')).keys()).length>=2);
  await context.setOffline(true);
  await page.reload({waitUntil:'domcontentloaded'});
  await expect(page.locator('.theater-stage canvas')).toHaveAttribute('data-envelope','draco-hdr');
  await page.getByRole('button',{name:'播放序章'}).click();
  await expect(page.locator('.reel [role=status]')).toBeVisible();
  await page.getByRole('button',{name:'播放第4幕 磷脂双层'}).click();
  await expect(page.locator('.reel__screen img')).toHaveJSProperty('naturalWidth',480);
  await context.setOffline(false);
});

test('减少动态效果时手动点播单幕，结束后不自动进入下一幕',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:390,height:844});
  await page.goto('/theater/chloroplast');
  await expect(page.locator('.reel video')).toHaveCount(0);
  await page.getByRole('button',{name:'播放序章'}).click();
  const movie=page.locator('.reel video');
  await expect(movie).toHaveJSProperty('readyState',4);
  await movie.evaluate((v:HTMLVideoElement)=>{v.currentTime=v.duration-.1});
  await expect(movie).toHaveJSProperty('ended',true);
  await expect(movie).toHaveAttribute('src','/prologue/1-small.mp4');
  await movie.press('Escape');
  await expect(page.locator('#theater-stage button').first()).toBeFocused();
});
