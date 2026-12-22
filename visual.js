/* Every plotted step belongs to a real row. Positions follow transaction order. */
'use strict';
function cashChart(el,points,idx,fmt,date) {
  const width=Math.max(266,Math.floor(el.getBoundingClientRect().width));
  const small=width<460,height=small?203:228;
  const x0=8,x1=width-10,top=33,bottom=height-36;
  const values=points.map(r=>r.balance);
  const hi=Math.max(...values,0),lo=Math.min(...values,0);
  const range=(hi-lo)||1;
  const x=i=>Math.round(x0+(x1-x0)*i/(values.length-1));
  const y=v=>Math.round(top+(hi-v)/range*(bottom-top));
  const zero=y(0);
  const path=values.map((v,i)=>(i?'H'+x(i)+'V':'M'+x(i)+' ')+y(v)).join(' ');
  const area=path+' V'+zero+'H'+x0+'Z';
  const hot=points[idx],pos=x(idx),val=y(hot.balance);
  const bubble=fmt(hot.balance);
  const bw=Math.max(54,Math.round(bubble.length*7.7+19));
  const bx=Math.min(width-bw-2,Math.max(3,pos-bw/2));
  const by=val-32;
  const bcol=hot.balance<0?'#ae391f':'#183f38';
  let out='<svg aria-hidden="true" viewBox="0 0 '+width+' '+height+'" xmlns="http://www.w3.org/2000/svg">';
  out+='<defs><pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(34)"><rect width="7" height="7" fill="#fbe2d6"/><line x1="0" x2="0" y1="0" y2="7" stroke="#df906e" stroke-width="2"/></pattern>';
  out+='<clipPath id="credit"><rect x="0" y="0" width="'+width+'" height="'+zero+'"/></clipPath><clipPath id="debt"><rect x="0" y="'+zero+'" width="'+width+'" height="'+height+'"/></clipPath></defs>';
  for(const n of [top,(top+bottom)/2,bottom]) {
    if(Math.abs(zero-n)>12)out+='<path d="M'+x0+' '+n+'H'+x1+'" stroke="#d4dbd0" stroke-dasharray="2 5" fill="none"/>';
  }
  out+='<path d="'+area+'" fill="#c5e2cd" clip-path="url(#credit)"/><path d="'+area+'" fill="url(#hatch)" clip-path="url(#debt)"/>';
  out+='<path d="M'+x0+' '+zero+'H'+x1+'" stroke="#7d9587" stroke-width="1.1" stroke-dasharray="5 4"/>';
  out+='<path d="M'+pos+' '+top+'V'+(bottom+5)+'" stroke="#597d70" stroke-dasharray="3 3" opacity=".62"/>';
  for (const [clip,color] of [['credit','#17664d'],['debt','#c44827']]) {
    out+='<path d="'+path+'" fill="none" stroke="'+color+'" stroke-width="3" stroke-linejoin="round" clip-path="url(#'+clip+')"/>';
  }
  const count=values.length;
  const slot=(x1-x0)/(count-1);
  const stride=Math.max(1,Math.ceil((small?62:72)/slot));
  const last=count-1;
  for(let i=0;i<count;i++) {
    if(i!==last && i>0 && (i%stride!==0 || x1-x(i)<60))continue;
    const anchor=i===0?'start':i===last?'end':'middle';
    out+='<text x="'+x(i)+'" y="'+(height-10)+'" text-anchor="'+anchor+'" class="num">'+(i===0?'Start':date(points[i].date))+'</text>';
  }
  if(zero>top+16 && !points.slice(0,Math.ceil(54/slot)).some(r=>Math.abs(y(r.balance)-zero)<16)){
    out+='<rect x="5" y="'+(zero-10)+'" width="23" height="19" rx="5" fill="#f8f7f0"/><text x="9" y="'+(zero+4)+'" class="num">$0</text>';
  }
  for(const [i,v] of values.entries()){
    out+='<g data-index="'+i+'"><rect x="'+(x(i)-slot/2)+'" y="0" width="'+slot+'" height="'+height+'" fill="transparent"/>';
    if(i===idx || slot>14)out+='<circle class="dot" cx="'+x(i)+'" cy="'+y(v)+'" r="'+(i===idx?6.4:4.3)+'" fill="'+(i===idx?'#ffcf6a':'#fffdf6')+'" stroke="'+(v<0?'#b13c20':'#17664d')+'" stroke-width="2.6"/>';
    out+='</g>';
  }
  out+='<g pointer-events="none"><rect x="'+bx+'" y="'+by+'" width="'+bw+'" height="22" rx="6" fill="'+bcol+'"/><text class="callout" text-anchor="middle" x="'+(bx+bw/2)+'" y="'+(by+15)+'">'+bubble+'</text></g></svg>';
  el.innerHTML=out;
}
