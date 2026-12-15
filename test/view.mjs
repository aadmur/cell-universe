import {chromium} from 'playwright';
const browser = await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--enable-unsafe-swiftshader','--no-sandbox']});
const [target='/', ...widths]=process.argv.slice(2);
for(let width of widths.map(Number)){
 const page=await browser.newPage({viewport:{width,height:width>800?900:844},reducedMotion:'reduce',serviceWorkers:'block'});
 page.on('pageerror',console.error);
 page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,500))});
 await page.goto('http://127.0.0.1:'+(process.env.PORT||'4183')+target);
 await page.waitForSelector('main');
 if(process.env.DARK)await page.getByRole('button',{name:/主题：/}).click();
 await page.waitForTimeout(1000);
 console.log(await page.evaluate(()=>[document.body.scrollWidth,document.querySelector('canvas')?.getBoundingClientRect(),document.body.innerText.slice(0,100)]));
 await page.screenshot({path:'test-results/screen'+width+'.png',timeout:40000});
 await page.close();
}
await browser.close()
