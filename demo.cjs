/* From the actual offline HTML to a captioned, silent screen demo. No live data. */
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const {chromium}=require('playwright'),{spawn}=require('node:child_process');
const {once}=require('node:events');
const {use,ink,mid,cream,mint,ember,sun,rust,sans,mono,serif}=require('./art.cjs');
const HTML=require('./build.cjs')(),filename='Demo.mp4',W=1600,H=900,FPS=8;
const focus=new Map();
const inspect=process.argv.includes('--proof'),explain=process.argv.includes('--script');
const records=[
 [7,'open','College/University division','Due First','Will the money be there|when tuition is due?'],
 [7,'home','The timing problem','$310 left.','A student adds up the term.|After tuition, rent and books,|the numbers look fine.'],
 [6,'bills','The timing problem','Jan 8','They have $1,700. Books|and transit take $270.|Tuition costs $2,400.'],
 [6,'low','Trace the balance','Short $970.','The bill comes first.|The striped area marks|cash they don’t have.'],
 [6,'deposit','Trace the balance','Jan 20','Twelve days later, the|$1,650 deposit brings|the balance back to $680.'],
 [7,'form','Enter your own figures','Count it once.','Aid paid straight to school|reduces tuition. Only cash|due in the bank counts as|a deposit.'],
 [6,'split','Try a split','Two dates.','What if $1,200 could wait|until Jan 22? The fictional|fee is $35 up front.'],
 [6,'compare','Compare both plans','$195 left.','That’s the lowest point.|The fee brings the final|balance down to $275.'],
 [7,'threshold','Test the minimum','Why $1,005?','That’s the original $970|gap plus $35. Moving one|cent less would leave a|shortfall.'],
 [5,'minimum','Test the minimum','Exactly $0.','Enough on paper.|Nothing left for a surprise.'],
 [6,'keep','Leave a cushion','Set aside $100.','Keep part of the opening|cash for emergencies.|The app moves no money.'],
 [6,'reserve','Leave a cushion','$1,105 later.','The minimum rises by $100.|Even the lowest day now|protects that cushion.'],
 [5,'late1','Stress test','One day late.','Aid on Jan 21 still works.|The second payment is|due the following day.'],
 [6,'late2','Stress test','Same day?','The model counts bills|before deposits. Aid on|Jan 22 is too late.'],
 [6,'late5','Stress test','Five days late.','With aid now on Jan 25,|even a larger split won’t|fix the timing.'],
 [6,'later','Find a better date','Jan 26','Try the first later date|that works. The school|would need to agree.'],
 [6,'note','Ask the right question','Get it in writing.','Check the amounts and fee|with the school. No email|is sent. The note leaves|out other spending.'],
 [6,'noaid','Check the risk','What if it falls|through?','Without aid, the term ends|short. Changing dates|can’t create money.'],
 [7,'mobile','Inside the app','One file.','HTML, CSS and JavaScript.|The chart is SVG. It works|offline with no sign-in,|tracking or account links.'],
 [7,'math','Inside the app','Every cent.','A running balance checks|every bill. A split can only|help between the two|payment dates.'],
 [7,'check','Inside the app','1,200 plans.','An independent test checks|the result against every|possible split on small|fictional budgets.'],
 [6,'end','College/University division','Due First','Check the day the bill is due.|Ask before it gets there.']
];
const seconds=records.reduce((s,r)=>s+r[0],0);
assert.ok(seconds>=120&&seconds<180);
if(explain){
 let t=0;for(const [dur,key,kicker,h,b] of records){
   console.log([String(Math.floor(t/60)).padStart(2,'0'),String(t%60).padStart(2,'0')].join(':')+'  '+kicker+' / '+h.replaceAll('|',' ')+'  '+b.replaceAll('|',' '));t+=dur;
 }
 console.log('Length '+t+' seconds. AI disclosure on the final card.');process.exit(0)
}
function baseline(c,n){
 const {box,line,word,spot,logo}=use(c);
 box(0,0,W,H,0,ink);
 for(let y=22;y<H;y+=36)for(let x=696;x<W;x+=36)spot(x,y,1.1,'#376759');
 if(n!==0&&n!==records.length-1){
   logo(91,87,.59);word('Due First.',136,103,48,cream,600,serif,350);
   word('COSMO HACKS 2026',1537,95,22,mint,500,mono,330,'right');
   line([[66,827],[1534,827]],'#446e63',3);
   line([[66,827],[66+1468*(n+1)/records.length,827]],sun,4);
   word('FICTIONAL STUDENT   /   CAD',66,873,19,mint,500,mono,521);
   word(String(n).padStart(2,'0')+'   /   '+(records.length-2),1534,873,19,mint,500,mono,250,'right');
 }
}
function fitWord(c,word,s,x,y,size,fill,weight,family,max){
 c.font=weight+' '+size+'px "'+family+'", Arial';
 const sz=Math.min(size,Math.floor(size*max/c.measureText(s).width));
 if(sz<29)throw Error('Caption too small '+s);
 word(s,x,y,sz,fill,weight,family,max+2);
}
function draw(n,capture){
 const cv=createCanvas(W,H),c=cv.getContext('2d'),{box,word,logo,slip,line,spot}=use(c);
 baseline(c,n);
 const [dur,key,kicker,head,copy]=records[n];
 if(key==='open'||key==='end'){
   logo(119,111,.88);word('COSMO HACKS 2026',193,127,32,mint,600,mono,610);
   word(kicker,78,264,48,sun,600,sans,842);
   word('Due First',66,464,165,cream,700,serif,810);spot(787,453,15,ember);
   copy.split('|').forEach((s,i)=>fitWord(c,word,s,80,584+i*71,57,cream,500,sans,850));
   if(key==='open')word('A STUDENT CASH CALENDAR   /   FICTIONAL CAD EXAMPLE',82,802,23,mint,500,mono,860);
   else{
     word('Built with OpenAI Codex assistance',81,766,30,mint,600,sans,825);
     word('Code, tests, artwork, writing and demo production',81,813,26,mint,500,sans,840);
   }
   slip(1232,450,1.07,.083);return cv;
 }
 const left=66,usable=517;
 word(kicker.toUpperCase(),left,262,23,mint,500,mono,usable);
 const lines=head.split('|');
 lines.forEach((s,i)=>fitWord(c,word,s,left-4,372+73*i,79,sun,600,serif,usable));
 copy.split('|').forEach((s,i)=>fitWord(c,word,s,left,460+73*(lines.length-1)+i*50,35,cream,500,sans,usable));
 if(key==='check'){
   box(624,148,907,615,22,cream);
   word('Test a split',681,242,62,ink,600,serif,764);
   word('JAN 8    /    HOW MUCH TO MOVE',684,301,23,mid,500,mono,787);
   const engine=require('./core.js');
   const table=[[100499,'$1,004.99'],[100500,'$1,005.00'],[120000,'$1,200.00']];
   for(const [i,[amount,label]] of table.entries()){
      const low=engine.analyze({...engine.sample(),split:true,moved:amount}).current.low;
      const value=(low<0?'−':'')+'$'+(Math.abs(low)/100).toFixed(2);
      const y=409+i*97;
      if(i===1)box(655,y-61,846,86,10,'#dceadf');
      word(label+' later',685,y,34,ink,600,mono,499);
      word(value+' low',1466,y,35,low<0?rust:ink,600,mono,360,'right');
   }
   line([[684,660],[1465,660]],'#c2d3c3',2);
   word('Same dates and $35 fee in all three cases.',684,715,30,mid,500,sans,798);
   return cv;
 }
 const limitW=918,limitH=654,ratio=Math.min(limitW/capture.width,limitH/capture.height);
 const w=Math.round(capture.width*ratio),h=Math.round(capture.height*ratio);
 const x=Math.round(1073-w/2),y=Math.round(459-h/2);
 box(x-3,y-3,w+6,h+6,22,cream);
 c.save();c.beginPath();c.roundRect(x,y,w,h,20);c.clip();
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 c.drawImage(capture,0,0,capture.width,capture.height,x,y,w,h);c.restore();
 return cv;
}
function tapFrame(cv,target,f){
 const next=createCanvas(W,H),c=next.getContext('2d');
 const t=Math.max(0,1-f/5)**2,x=target.x+35*t,y=target.y+45*t;
 c.drawImage(cv,0,0);
 if(f>=5){
   c.globalAlpha=1-(f-5)/4;
   const r=15+(f-5)*8;
   c.strokeStyle='#c94721';c.lineWidth=4;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke();c.globalAlpha=1;
 }
 c.save();c.translate(x,y);c.rotate(-.2);
 c.beginPath();c.moveTo(0,0);c.lineTo(6,34);c.lineTo(14,26);c.lineTo(22,41);c.lineTo(30,37);c.lineTo(22,22);c.lineTo(33,21);c.closePath();
 c.lineJoin='round';c.fillStyle=sun;c.fill();c.strokeStyle=ink;c.lineWidth=3;c.stroke();c.restore();
 return next;
}
async function film(){
 const browser=await chromium.launch({executablePath:process.env.BROWSER_FILE||undefined,headless:true,args:['--disable-background-networking','--disable-component-update','--disable-sync','--disable-gpu']});
 const problems=[];
 let child,done,last=null;
 try{
   const page=await browser.newPage({viewport:{width:1190,height:1360},deviceScaleFactor:1.5,offline:true,serviceWorkers:'block',reducedMotion:'reduce'});
   page.setDefaultTimeout(3000);
   page.on('request',()=>problems.push('unexpected request'));
   page.on('pageerror',e=>problems.push(e.message));
   page.on('console',m=>{if(m.type()==='error')problems.push(m.text())});
   await page.setContent(HTML);
   if(!inspect){
     if(fs.existsSync(filename))throw Error('Choose a fresh output name.');
     child=spawn('ffmpeg',['-hide_banner','-loglevel','error','-n','-threads','1','-filter_threads','1','-framerate',String(FPS),'-f','image2pipe','-vcodec','png','-i','pipe:0','-an','-vf','fps=24','-c:v','libx264','-pix_fmt','yuv420p','-preset','veryfast','-threads','1','-crf','18','-movflags','+faststart',filename],{stdio:['pipe','ignore','inherit']});
     done=once(child,'exit');child.stdin.on('error',e=>problems.push(e.message));
   }
   async function send(buffer,count){
     for(let i=0;i<count;i++){
       assert.deepEqual(problems,[]);
       if(!child.stdin.write(buffer))await once(child.stdin,'drain');
     }
   }
   const click=async id=>{await page.locator('#'+id).click();await page.mouse.move(2,2)};
   const get=async id=>page.locator('#'+id).innerText();
   let shotKey;
   const capture=async (start,end=start,pad=12)=>{
     const [target,fraction=.5]=({low:['#next'],threshold:['#try'],keep:['#save'],reserve:['#delay',.05],late1:['#delay',.081],late2:['#delay',.176],late5:['#try']})[shotKey]||[];
     const control=target?await page.locator(target).boundingBox():null;
     const a=await page.locator(start).boundingBox(),b=await page.locator(end).boundingBox();
     const left=Math.max(0,Math.floor(Math.min(a.x,b.x)-pad)),top=Math.max(0,Math.floor(a.y-(start==='#summary'?0:pad)));
     const right=Math.min(page.viewportSize().width,Math.ceil(Math.max(a.x+a.width,b.x+b.width)+pad));
     const bot=Math.min(page.viewportSize().height,Math.ceil(b.y+b.height+pad));
     const buffer=await page.screenshot({clip:{x:left,y:top,width:right-left,height:bot-top},type:'png',animations:'disabled'});
     const im=await loadImage(buffer);
     if(control){
       const f=Math.min(918/(right-left),654/(bot-top));
       const x=1073+(control.x+control.width*fraction-(left+right)/2)*f;
       const y=459+(control.y+control.height/2-(bot+top)/2)*f;
       assert.ok(x>610&&x<1538&&y>126&&y<788,'pointer out of crop');
       focus.set(im,{x,y});
     }
     return im;
   };
   const proof=createCanvas(1440,Math.ceil(records.length/3)*270);const ctx=proof.getContext('2d');
   const advance=async times=>{for(let i=0;i<times;i++)await page.locator('#delay').press('ArrowRight');await page.locator('#delay').blur()};
   for(const [n,[dur,key]] of records.entries()){
     let cap=null;shotKey=key;
     if(key==='home')cap=await capture('header','#items');
     if(key==='bills')cap=await capture('.paperHead','.item:nth-child(5)',16);
     if(key==='low'){assert.equal(await get('minimum'),'−$970');cap=await capture('#summary','.inspect');}
     if(key==='deposit'){await click('next');assert.match(await get('pointRead'),/680/);cap=await capture('figure');}
     if(key==='form'){await click('edit');cap=await capture('#title','#formBody p:nth-child(3)');await click('cancel');}
     if(key==='split'){await click('split');assert.equal(await get('minimum'),'$195');cap=await capture('.switchRow','figure');}
     if(key==='compare')cap=await capture('.totals','#compare',18);
     if(key==='threshold')cap=await capture('#lag','.answer');
     if(key==='minimum'){await click('try');assert.equal(await get('minimum'),'$0');cap=await capture('#summary','figure');}
     if(key==='keep'){await click('cushion');await page.locator('[name=reserve]').fill('100');cap=await capture('#dialog','#dialog',0);await click('save');}
     if(key==='reserve'){assert.match(await get('why'),/1,105/);await click('try');cap=await capture('#lag','.answer');}
     if(key==='late1'){await advance(1);cap=await capture('#lag','.answer');}
     if(key==='late2'){await advance(1);assert.match(await get('why'),/Jan 23/);cap=await capture('#lag','.answer');}
     if(key==='late5'){await advance(3);assert.match(await get('why'),/Jan 26/);cap=await capture('#lag','.answer');}
     if(key==='later'){await click('try');assert.equal(await get('minimum'),'$0');cap=await capture('#summary','figure');}
     if(key==='note'){await click('ask');cap=await capture('#dialog','#dialog',0);await click('save');}
     if(key==='noaid'){await click('exclude');cap=await capture('#lag','.answer');}
     if(key==='mobile'){
       await click('reset');await click('save');await page.setViewportSize({width:428,height:1350});
       await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
       cap=await capture('header','figure',12);
     }
     if(key==='math'){
       await page.setViewportSize({width:1190,height:1360});await click('math');cap=await capture('#title','#formBody .calc:last-of-type',16);await click('save');
     }
     assert.deepEqual(problems,[]);
     const cv=draw(n,cap),target=focus.get(cap);
     if(inspect){
       ctx.drawImage(target?tapFrame(cv,target,6):cv,n%3*480,Math.floor(n/3)*270,480,270);
       if(process.argv.includes('--'+key))console.log('IMG'+cv.toBuffer('image/jpeg',91).toString('base64'));
     }else{
       let steps=0;
       if(last){
         const blend=createCanvas(W,H),mix=blend.getContext('2d');
         for(const opacity of [.22,.68,.94]){
           mix.globalAlpha=1;mix.drawImage(last,0,0);mix.globalAlpha=opacity;mix.drawImage(cv,0,0);
           await send(blend.toBuffer('image/png'),1);steps++;
         }
       }
       const still=cv.toBuffer('image/png');
       await send(still,dur*FPS-steps-(target?9:0));
       if(target)for(let f=0;f<9;f++)await send(tapFrame(cv,target,f).toBuffer('image/png'),1);
       last=cv;console.log(n+1,key);
     }
   }
   if(inspect)console.log('IMG'+proof.toBuffer('image/jpeg',88).toString('base64'));
   else {child.stdin.end();const [code]=await done;assert.equal(code,0);console.log(filename,seconds+'s');}
 }finally{
   if(child&&!child.stdin.writableEnded)child.stdin.end();
   await browser.close();
 }
}
film().catch(e=>{console.error(e);process.exitCode=1});
