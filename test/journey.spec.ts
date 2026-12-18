import {test,expect} from '@playwright/test';
import {journey} from '../src/content/journey';
import {readFile} from 'node:fs/promises';
import {seo} from '../src/content/site';

test('玉米直达链接从首次挂载起只显示 2 m，覆盖上次自由探索的深度',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.addInitScript(()=>{
    localStorage.setItem('pca-app',JSON.stringify({state:{freeExplore:true,journeyDepth:6.6},version:0}));
    const readings=new Set<string>();
    Object.assign(window,{readings});
    new MutationObserver(()=>{
      const text=document.querySelector('.scale-meter strong')?.textContent;
      if(text)readings.add(text);
    }).observe(document,{subtree:true,childList:true,characterData:true});
  });
  await page.goto('/?stop=maize');
  await expect(page.locator('.station-story h2')).toHaveText('一株玉米');
  await expect(page.locator('.scale-meter strong')).toHaveText('2 m');
  await expect(page.locator('.lens canvas')).toBeVisible();
  await page.waitForTimeout(1200);
  await expect(page.locator('.skip-film')).toHaveCount(0);
  expect(await page.evaluate(()=>Array.from((window as Window & {readings:Set<string>}).readings))).toEqual(['2 m']);
});

test('所有章节在执行脚本前已提供独立的元信息',async()=>{
  for(const [url,meta] of Object.entries(seo)){
    const html=await readFile('dist'+url+'/index.html','utf8');
    expect(html).toContain('<title>'+meta.title+'</title>');
    expect(html).toContain('name="twitter:image"');
    expect(html).toContain('property="og:image"');
    expect(html).toContain('LearningResource');
  }
});

test('滚动同步站点并保留参数，刷新不跳站，自由探索不改地址',async({page})=>{
  await page.goto('/?from=lesson&stop=maize');
  await expect(page.locator('.station-story h2')).toHaveText('一株玉米');
  const historySize=await page.evaluate(()=>history.length);
  const caption=await page.locator('.station-story p').evaluate(p=>{
    const node=p.firstChild!,r=new Range(), lines:Record<number,string>={};
    for(let i=0;i<node.textContent!.length;i++){
      r.setStart(node,i);r.setEnd(node,i+1);
      const y=Math.round(r.getBoundingClientRect().y);
      lines[y]=(lines[y]??'')+node.textContent![i];
    }
    return Object.values(lines);
  });
  expect(caption.at(-1)!.length).toBeGreaterThan(2);
  await page.getByRole('button',{name:/站点 4/}).click();
  await expect(page).toHaveURL(/\?from=lesson&stop=cell$/);
  expect(await page.evaluate(()=>history.length)).toBe(historySize);
  await page.reload();
  await expect(page.locator('.station-story h2')).toHaveText('单个植物细胞');
  await expect.poll(()=>page.evaluate(()=>scrollY/innerHeight)).toBe(4);
  await page.getByRole('button',{name:'自由探索'}).click();
  await page.getByRole('button',{name:/站点 2/}).click();
  await expect(page.locator('.scale-meter strong')).toHaveText('5 cm');
  await expect(page).toHaveURL(/\?from=lesson&stop=cell$/);
  await page.locator('.intro-actions button[aria-pressed=true]').click();
  await expect(page).toHaveURL(/\?from=lesson&stop=leaf$/);
  await page.evaluate(()=>scrollTo({top:innerHeight*3,behavior:'instant'}));
  await expect(page).toHaveURL(/\?from=lesson&stop=tissue$/);
  await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
  await expect(page).toHaveURL(/\?from=lesson$/);
  expect(await page.evaluate(()=>history.length)).toBe(historySize);
});

test('七站都可直达，普通滚轮不劫持，剧场切换保留 WebGL 上下文',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:1024,height:730});
  const errors:string[]=[];
  page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|3D 舞台无法初始化/.test(m.text()))errors.push(m.text())});
  await page.goto('/');
  const stage=page.locator('.lens canvas');
  await expect(stage).toBeVisible();
  expect(await stage.getAttribute('data-envelope')).toBeNull();
  const visibleLabels=page.locator('.landmark:visible');
  await expect(visibleLabels).toHaveCount(5);
  const old=await stage.elementHandle();
  await stage.focus();
  await stage.hover();
  await page.mouse.wheel(0,250);
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBeGreaterThan(50);
  for(const [i,stop] of journey.stops.entries()){
    await page.locator('.station-track button').nth(i).click();
    await expect(page.locator('.station-story h2')).toHaveText(stop.title);
    if (i===4) await expect(stage).toHaveAttribute('data-envelope','draco-hdr');
    await expect(page.locator('.scale-meter strong')).toHaveText(journey.hero.units[i]);
    await expect(visibleLabels).toHaveCount(i===0?6:i===3?5:0);
    if(i!==0&&i!==3)await expect(page.getByRole('button',{name:'结构标签'})).toBeDisabled();
    const nonEmpty=await stage.evaluate((canvas:HTMLCanvasElement)=>{
      const out=document.createElement('canvas');
      out.width=100;out.height=80;
      const ctx=out.getContext('2d')!;
      ctx.drawImage(canvas,0,0,100,80);
      const pixels=ctx.getImageData(0,0,100,80).data;
      let occupied=0;
      for(let j=0;j<pixels.length;j+=4){
        if(Math.abs(pixels[j]-250)+Math.abs(pixels[j+1]-244)+Math.abs(pixels[j+2]-232)>75)occupied++;
      }
      return occupied;
    });
    expect(nonEmpty,stop.title).toBeGreaterThan(75);
  }
  await page.getByRole('button',{name:'自由探索'}).click();
  await expect(page.getByRole('slider',{name:'缩放深度'})).toBeVisible();
  await stage.press('-');
  await stage.press('Escape');
  await page.getByRole('button',{name:/主题：孔版纸感/}).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme','theater');
  await page.waitForTimeout(500);
  expect(await old!.evaluate(node=>node.isConnected)).toBe(true);
  expect(errors).toEqual([]);
});

test('手机可开启六处玉米地标，点开说明后关闭标签',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/?stop=maize');
  const toggle=page.getByRole('button',{name:'结构标签'});
  const labels=page.locator('.landmark:visible');
  await expect(toggle).toHaveAttribute('aria-pressed','false');
  await expect(labels).toHaveCount(0);
  await toggle.click();
  await expect(labels).toHaveCount(6);
  const tray=await page.locator('.station-tray').boundingBox();
  const boxes=await labels.evaluateAll(els=>els.map(el=>el.getBoundingClientRect().toJSON()));
  for(const [i,b] of boxes.entries()){
    expect(b.left>=0 && b.right<=390 && b.top>=0 && b.bottom<tray!.y).toBeTruthy();
    expect(b.width>=44&&b.height>=44).toBeTruthy();
    for(const a of boxes.slice(i+1))expect(b.right<=a.left || b.left>=a.right || b.bottom<=a.top || b.top>=a.bottom).toBeTruthy();
  }
  await page.getByRole('button',{name:'果穗',exact:true}).click();
  await expect(page.getByRole('dialog',{name:'果穗'})).toContainText('苞叶');
  await page.keyboard.press('Escape');
  await toggle.click();
  await expect(labels).toHaveCount(0);
});

test('分裂环形导航、逐帧控制和两个分子舞台都能使用',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/processes/mitosis');
  await page.locator('.cycle-ring').getByText('S',{exact:true}).click();
  await expect(page.locator('.cycle-band p')).toContainText('核 DNA 复制');
  await page.locator('.cycle-ring').getByText('细胞板',{exact:true}).click();
  await expect(page.locator('.process-caption h2')).toContainText('细胞板');
  for(const path of ['/processes/photosynthesis','/processes/respiration?step=4']){
    await page.goto(path);
    await expect(page.locator('.theater-stage canvas')).toBeVisible();
    await expect(page.locator('.theater-fallback')).toHaveCount(0);
    await page.getByRole('button',{name:'前进一帧'}).click();
    await expect(page.locator('#process-progress')).not.toHaveValue('0');
    await page.getByRole('button',{name:'切换至全流程示意图'}).click();
    await expect(page.locator('.process-svg')).toBeVisible();
  }
});

test('拖动执行色素实验，刷新后保留四条色带，导出包含实验数据',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/lab/pigment');
  const svg=page.locator('.lab-visual--pigment svg').first();
  await svg.scrollIntoViewIfNeeded();
  for(let i=0;i<4;i++){
    const handle=svg.locator('circle[r="27"]');
    await expect(handle).toBeVisible();
    const target=svg.locator('circle[r="42"]');
    const from=(await handle.boundingBox())!;
    const to=(await target.boundingBox())!;
    await page.mouse.move(from.x+from.width/2,from.y+from.height/2);
    await page.mouse.down();
    await page.mouse.move(to.x+to.width/2,to.y+to.height/2,{steps:6});
    await page.mouse.up();
    await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('pca-lab')!).state.pigment.stage)).toBeGreaterThan(i);
  }
  await expect(svg.locator('.lab-band')).toHaveCount(4);
  await page.reload();
  await expect(svg.locator('.lab-band')).toHaveCount(4);
  await page.goto('/classroom#data');
  const saved=page.waitForEvent('download');
  await page.getByRole('button',{name:'导出学习数据'}).click();
  const json=JSON.parse(await readFile(await (await saved).path(),'utf8'));
  expect(json.data['pca-lab'].state.pigment.stage).toBe(5);
  expect(json.data['pca-app'].state.visited).toContain('/lab/pigment');
});
