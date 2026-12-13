import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
const browser = await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
await mkdir('test-results',{recursive:true});
page.on('pageerror',e=>console.error(e.message));
page.on('console',m=>{if(['error','warning'].includes(m.type())&&!m.text().includes("GPU stall"))console.log(m.text().slice(0,450))});
const visit=async target=>{await page.goto('http://127.0.0.1:'+(process.env.PORT||'5173')+target);await page.waitForSelector('main');await page.waitForTimeout(400)};
const shot=async name=>{
  console.log(name,await page.locator('.theater-fallback').count());
  await page.screenshot({path:'test-results/'+name+'.png',timeout:35000});
};
await visit('/');
await shot('home');
await page.getByRole('button',{name:/主题：/}).click();
await page.waitForTimeout(500);
await shot('dark');
await page.getByRole('button',{name:/主题：/}).click();
for(const i of [0,1,2,4,5,6]){
  await page.locator('.station-track button').nth(i).click();
  await page.waitForTimeout(600);
  await shot('stop'+i);
}
for(const [i,target] of ['/theater/chloroplast','/theater/mitochondrion?view=membrane','/atlas','/processes/photosynthesis','/lab/photosynthesis','/exam'].entries()){
 await visit(target);
 await shot('route'+i);
}
await browser.close();
