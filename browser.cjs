'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const build=require('./build.cjs');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_FILE||undefined,
    args:['--disable-background-networking','--disable-component-update','--disable-sync','--disable-gpu']});
  const errors=[],requests=[];
  const html=build(), file=path.resolve('Due First.html');
  if(fs.existsSync(file))assert.equal(fs.readFileSync(file,'utf8'),html,'Distribution is stale');
  try {
    const page=await browser.newPage({offline:true,reducedMotion:'reduce',serviceWorkers:'block',hasTouch:true});
    page.setDefaultTimeout(2300);
    page.on('request',r=>{if(!r.url().startsWith('file:'))requests.push(r.url())});
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    const txt=s=>page.locator('#'+s).innerText(),click=s=>page.locator('#'+s).click();
    const fill=(key,value)=>page.locator('[name="'+key+'"]').fill(value);
    const resize=async width=>{
      await page.setViewportSize({width,height:width<550?730:860});
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    };
    async function fit(stage){
      const over=await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('main, .receipt, .item, .desk, .answer, .totals, #compare, header, dialog[open], form, .row, .fields, .inspect, .brand, button')].filter(e=>e.clientWidth>0&&e.scrollWidth>e.clientWidth+2).map(e=>[e.tagName,e.id,e.className,e.scrollWidth,e.clientWidth]));
      assert.deepEqual(over,[],stage+' overflow '+JSON.stringify(over.slice(0,3)));
    }
    for(const width of [320,360,390,600,601,768,840,1024,1280,1440]){
      await resize(width);
      if(fs.existsSync(file))await page.goto(pathToFileURL(file).href);
      else {await page.goto('about:blank'); await page.setContent(html);}
      assert.equal(await txt('headline'),'Short by $970.');
      assert.match(await txt('minimum'),/−\$970/);
      assert.match(await txt('balance'),/^\$310$/);
      assert.equal(await page.locator('.item').count(),8);
      await fit(width+' example');
      await page.locator('#split').tap();
      assert.match(await txt('headline'),/195/);
      assert.match(await txt('deadline'),/Jan 21/);
      assert.match(await txt('why'),/1,005/);
      await fit(width+' split');
      await click('cushion');await fill('reserve','1701');await click('save');assert.match(await txt('error'),/cannot exceed/);
      await fill('reserve','100');await click('save');assert.equal(await txt('minimum'),'$95');
      assert.equal(await txt('balance'),'$175');assert.match(await txt('why'),/1,105/);
      await click('cushion');await fill('reserve','0');await click('save');assert.equal(await txt('minimum'),'$195');
      await page.locator('#delay').focus();
      await page.keyboard.press('ArrowRight');assert.match(await txt('headline'),/195/);
      for(let i=0;i<4;i++)await page.keyboard.press('ArrowRight');
      assert.equal(await txt('offset'),'5 days late');
      assert.equal(await txt('headline'),'Short by $1,005.');
      assert.match(await txt('why'),/Jan 26/);
      await click('try');assert.match(await txt('headline'),/zero/);
      await click('ask');await fit(width+' school');
      const note=await page.locator('textarea').inputValue();
      assert.match(note,/1,395/);assert.match(note,/1,005/);assert.match(note,/Jan 26/);assert.doesNotMatch(note,/Rent|1,700|Part-time|Transit/);
      await page.keyboard.press('Escape');
      await page.locator('#exclude').check();assert.equal(await page.locator('#delay').isDisabled(),true);
      assert.equal(await txt('balance'),'−$1,375');assert.match(await txt('atitle'),/won’t cover/);
      await click('reset');await click('cancel');assert.match(await txt('balance'),/1,375/);
      await click('reset');await click('save');
      await click('next');assert.match(await txt('pointRead'),/Aid deposit/);
      await click('prev');assert.match(await txt('pointRead'),/Tuition/);
      await page.locator('g[data-index="1"] rect').tap();
      assert.match(await txt('pointRead'),/Books/);
      await click('mine');await fit(width+' plan');
      for(const [key,value] of Object.entries({opening:'960.01',due:'2027-01-08',tuition:'2500',credit:'3000',aid:'1100',release:'2027-01-10'}))await fill(key,value);
      await click('save');assert.match(await txt('error'),/cannot exceed/);
      await fill('credit','500');await click('save');
      assert.equal(await txt('balance'),'$60.01');assert.equal(await txt('minimum'),'−$1,039.99');
      assert.equal(await page.locator('.item').count(),3);
      await click('try');assert.match(await txt('headline'),/zero/);
      await click('add');await fill('name','<b>Book</b> & café');await fill('amount','18.07');await fill('date','2027-02-27');await click('save');
      assert.equal(await txt('balance'),'$41.94');assert.equal(await page.locator('#items b').count(),0);
      assert.match(await txt('items'),/<b>Book/);
      await page.locator('.item').last().click();await fill('amount','7.02');await click('save');
      assert.equal(await txt('balance'),'$52.99');
      await page.locator('.item').last().click();await click('remove');assert.equal(await txt('balance'),'$60.01');
      await click('math');await fit(width+' math');await click('save');
      await click('how');await page.keyboard.press('Escape');
      await click('edit');await fill('moved','0');await page.locator('[name=split]').uncheck();await fill('credit','2500');await fill('aid','0');await click('save');
      assert.equal(await page.locator('#dialog').isVisible(),false,await txt('error'));assert.equal(await page.locator('#split').isDisabled(),true);assert.equal(await page.locator('#lag').isHidden(),true);
      await click('add');await fill('name','x'.repeat(46));await fill('amount','9999999.99');await fill('date','2026-12-18');await click('save');await fit(width+' large amount');
      assert.equal(await txt('balance'),'−$9,999,039.98');
      await click('reset');await click('save');assert.equal(await txt('balance'),'$310');
      assert.deepEqual(await page.evaluate(()=>{const ids=Array.from(document.querySelectorAll('[id]'),e=>e.id);return ids.filter((id,i)=>ids.indexOf(id)!==i)}),[]);
      assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
      console.log('PASS',width,'px');
    }
    console.log('PASS: real UI, no external requests or browser errors');
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1});
