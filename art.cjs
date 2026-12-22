/* Cover art and film title cards. The till slip is drawn from the running example. */
'use strict';
const {createCanvas}=require('@napi-rs/canvas'),fs=require('node:fs');
const D=require('./core.js');
const ink='#123c35',mid='#245449',cream='#fcf8eb',mint='#bfe5cd',sun='#ffcf6b',ember='#ff805e',rust='#ab3b21',mono='Menlo',sans='Helvetica Neue',serif='Iowan Old Style';
function use(c) {
 const box=(x,y,w,h,r,fill)=>{c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()};
 const line=(p,col,stroke=3,dash=[])=>{c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.lineJoin='round';c.lineCap='round';c.setLineDash(dash);c.lineWidth=stroke;c.strokeStyle=col;c.stroke();c.setLineDash([])};
 const word=(s,x,y,size,color=ink,weight=500,family=sans,fit=1800,align='left',italic=false)=>{
   c.font=(italic?'italic ':'')+weight+' '+size+'px "'+family+'", Arial';
   c.textBaseline='alphabetic';c.textAlign=align;
   let wd=c.measureText(s).width;
   if(wd>fit)throw Error('Too wide by '+(wd-fit).toFixed(1)+' px at '+size+'pt: '+s);
   c.fillStyle=color;c.fillText(s,x,y);c.textAlign='left';
 };
 const spot=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill()};
 function logo(x,y,scale,fg=cream,bg=ink){
   c.save();c.translate(x,y);c.scale(scale,scale);c.rotate(-.15);
   box(-43,-36,86,79,14,fg);
   line([[-40,-16],[40,-16]],ember,9);
   for(const dx of [-22,22])line([[dx,-42],[dx,-27]],ember,9);
   line([[-21,9],[-7,23],[21,-3]],bg,9);c.restore();
 }
 function slip(x,y,s,angle){
   c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);c.translate(-242,-317);
   c.shadowBlur=52;c.shadowOffsetX=7;c.shadowOffsetY=21;c.shadowColor='rgba(2,20,15,.26)';
   c.beginPath();c.moveTo(0,0);c.lineTo(484,0);c.lineTo(484,622);for(let i=21;i>=0;i--){c.lineTo(i*22+11,634);c.lineTo(i*22,622)}
   c.closePath();c.fillStyle=cream;c.fill();c.shadowColor='transparent';
   c.save();c.beginPath();c.rect(0,0,484,13);c.clip();
   for(let i=0;i<19;i++)line([[i*30-8,15],[i*30+5,-4]],i%2?ember:mid,18);
   c.restore();
   word('WINTER 2027',34,67,21,mid,600,mono,310);word('CAD',450,67,21,mid,600,mono,80,'right');
   word('Money in & out',34,133,49,ink,600,serif,424);
   line([[34,160],[450,160]],'#9caf9e',2,[6,6]);
   const p=D.sample(),m=D.analyze(p).base;
   const dollar=n=>(n<0?'−':'')+'$'+(Math.abs(n)/100).toLocaleString('en-CA');
   for(const [i,row] of [[0,['Starting cash',p.opening]],[1,['Books & bus',-27000]],[2,['Tuition',-p.tuition]],[3,['Aid deposit',p.aid]],[4,['Other net',m.end-p.opening+27000+p.tuition-p.aid]]]){
     const yy=203+i*50;
     if(i===2)box(20,yy-35,444,46,10,'#faddc9');
     word(row[0],35,yy,28,i===2?rust:ink,500,sans,240);
     word((i===3?'+':'')+dollar(row[1]),449,yy,28,i===2?rust:ink,600,mono,166,'right');
   }
   line([[34,439],[450,439]],'#9caf9e',2,[6,6]);
   word('Jan 8 low',35,495,30,rust,600,sans,240);word(dollar(m.low),449,495,34,rust,700,mono,192,'right');
   word('Feb 10 finish',35,566,30,ink,600,sans,240);word('+'+dollar(m.end),449,566,34,ink,700,mono,192,'right');
   c.restore();
 }
 return {box,line,word,spot,logo,slip};
}
function cover(){
 const cv=createCanvas(1440,960),c=cv.getContext('2d'),{box,word,logo,slip,line,spot}=use(c);
 box(0,0,1440,960,0,ink);
 for(let y=0;y<960;y+=38)for(let x=796;x<1440;x+=38)spot(x,y,1.55,'#457066');
 logo(127,128,1.08);word('STUDENT CASH CALENDAR',213,142,30,mint,500,mono,595);
 word('Due First',70,363,158,cream,700,serif,732);spot(747,350,15,ember);
 word('$310 ahead',83,517,81,mint,500,serif,680,'left',true);
 word('at the end of term.',87,572,42,cream,500,sans,680);
 word('$970 short',83,716,81,sun,500,serif,680,'left',true);
 word('when tuition is due.',87,771,42,cream,500,sans,680);
 line([[87,866],[738,866]],'#63877b',2);word('FICTIONAL EXAMPLE  /  CAD',87,914,21,mint,500,mono,640);
 slip(1100,479,1.06,.092);
 return cv;
}
if(require.main===module){
 const art=cover();
 if(process.argv[2]==='--preview'){
  const thumb=createCanvas(810,540);thumb.getContext('2d').drawImage(art,0,0,810,540);
  console.log('IMG'+thumb.toBuffer('image/jpeg',88).toString('base64'));
 }else fs.writeFileSync('Cover.png',art.toBuffer('image/png'),{flag:'wx'});
}
module.exports={use,ink,mid,cream,mint,sun,ember,rust,mono,sans,serif};
