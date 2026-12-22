'use strict';
(() => {
  const $=id=>document.getElementById(id), on=(id,fn)=>$(id).addEventListener('click',fn);
  const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const asInput=n=>(n/100).toFixed(2).replace(/\.00$/,'');
  const fmt=(n,positive=false)=>(n<0?'−':positive&&n?'+':'')+'$'+(Math.abs(n)/100).toLocaleString('en-CA',{minimumFractionDigits:n%100?2:0,maximumFractionDigits:2});
  const month=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const day=(s,year=false)=>month[Number(s.slice(5,7))-1]+' '+Number(s.slice(8))+(year?', '+s.slice(0,4):'');
  const full=s=>day(s,true);
  const paid=n=>n<0?fmt(-n)+' short':n===0?'at zero':fmt(n)+' ahead';
  let p=Due.sample(),personal=false,a,points,index=0,multiYear=false;
  const date=s=>day(s,multiYear);
  const net=()=>p.tuition-p.credit;

  const iconArrow='<svg class="ico" aria-hidden="true"><use href="#arrow"/></svg>';
  function drawPoint(i){
    index=Math.max(0,Math.min(points.length-1,i));
    const row=points[index];
    $('prev').disabled=index===0;$('next').disabled=index===points.length-1;
    $('pointRead').innerHTML=(row.date?date(row.date)+' · ':'')+esc(row.name)+' <small> &nbsp;→&nbsp; </small> <span class="'+(row.balance<0?'debt':'')+'">'+fmt(row.balance)+'</span>';
    document.querySelectorAll('.item').forEach((btn,j)=>btn.classList.toggle('active',j===index));
    cashChart($('chart'),points,index,fmt,day);
  }
  function ledger(){
    const c=a.current;
    $('items').innerHTML=points.map((r,i)=>{
      const label=(r.date?full(r.date):'Opening')+', '+r.name+', '+fmt(r.amount,i>0)+', balance '+fmt(r.balance)+'. Edit';
      const amount=i===0?'neutral':r.amount>0?'up':'';
      return '<button type="button" class="item'+(r===c.lowest&&c.gap?' bad':'')+'" data-i="'+i+'" aria-label="'+esc(label)+'"><span class="day">'+(i?day(r.date)+(multiYear?'<br>'+r.date.slice(0,4):''):'Start')+'</span><span class="title">'+esc(r.name)+'</span><span class="amt '+amount+'">'+fmt(r.amount,i>0)+'</span></button>';
    }).join('');
    $('minimum').textContent=fmt(c.low);$('balance').textContent=fmt(c.end);
    $('minimum').classList.toggle('negative',c.low<0);
    $('balance').classList.toggle('negative',c.end<0);
    $('status').textContent=(personal?'Custom':'Example')+' · CAD';
    const years=points.slice(1).map(r=>r.date.slice(0,4));
    $('years').textContent=multiYear?years[0]+'–'+years.at(-1):years[0];
    $('feeCaption').textContent=(p.split?'The first payment includes a '+fmt(p.fee)+' example fee. ':'')+
      (p.credit?fmt(p.credit)+' credited directly against tuition. ':'')+
      (p.reserve?fmt(p.reserve)+' held back from '+fmt(p.opening)+'. All balances exclude that cushion. ':'')+
      (p.exclude&&p.aid?'Cash aid excluded. ':'')+'Bills come before deposits on the same day.';
    $('add').disabled=p.entries.length>=60;
  }
  function compare(){
    $('compare').hidden=!a.trial;
    if(!a.trial){$('compare').replaceChildren();return;}
    const num=n=>'<td class="'+(n<0?'negative':'')+'">'+fmt(n)+'</td>';
    const row=(name,result)=>'<tr'+(a.current===result?' class="isPlan"':'')+'><th scope="row">'+name+'</th>'+num(result.low)+num(result.end)+'</tr>';
    $('compare').innerHTML='<table aria-label="Full payment and split compared"><thead><tr><th scope="col">Plan</th><th scope="col">Lowest</th><th scope="col">Final</th></tr></thead><tbody>'+row('In full',a.base)+row('Split',a.trial)+'</tbody></table>';
  }
  function cutoff(){
    const d=a.deadline;
    const out=$('deadline');out.className='';
    if(d.kind==='by'){
      const late=p.exclude||a.arrival>d.day;
      if (late) out.className='late';
      out.innerHTML='To cover every bill, aid must clear by <b>'+date(d.day)+'</b>.'+
        (!p.exclude&&d.buffer>=0&&d.buffer<=30&&d.buffer>=p.delay?
          ' '+(d.buffer===p.delay?'One day later leaves a gap.':(d.buffer-p.delay)+' more day'+(d.buffer-p.delay===1?'':'s')+' of leeway.'):'');
    }else if(d.kind==='insufficient'){
      out.textContent='Even an earlier deposit leaves a '+fmt(d.extra)+' gap.';
    }else if(d.kind==='optional')out.textContent='These bills fit even without the aid deposit.';
    else if(d.kind==='before')out.textContent='The deposit would need to arrive before the first bill.';
    else out.textContent='';
  }
  function describe(){
    const c=a.current;
    const deficit=c.gap>0,amount=deficit?c.gap:c.low;
    const headline=$('headline');
    headline.className=(deficit?'':'good ')+(fmt(amount).length>8?'long':'');
    headline.innerHTML=deficit?'Short by <em>'+fmt(c.gap)+'.</em>':!amount?'Right at <em>zero.</em>':'<em>'+fmt(c.low)+'</em> to spare.';
    const lowPoint=c.lowest?'<b>'+date(c.lowest.date)+'</b>':'the start';
    let desc;
    if(deficit) {
      const entry=c.first===c.lowest?'':(' You first go below zero on <b>'+date(c.first.date)+'</b>.');
      const reason=c.lowest.key==='tuition'&&!p.split?'Tuition is due':c.lowest.key==='second'?'The second payment is due':'Your balance is lowest';
      const when=a.arrival&&a.arrival>c.lowest.date&&c.lowest.key==='tuition'?', before your aid clears on <b>'+date(a.arrival)+'</b>':'';
      desc=reason+' on '+lowPoint+when+'.'+entry+' You finish <b>'+paid(c.end)+'</b>.';
    } else {
      desc='Your lowest balance is '+(c.lowest?'on '+lowPoint:'at the start')+'. You finish <b>'+paid(c.end)+'</b>'+
        (p.split&&p.fee?' after a '+fmt(p.fee)+' fee':'')+'.';
    }
    if(p.reserve)desc+=' These figures set aside '+fmt(p.reserve)+'.';
    $('detail').innerHTML=desc;
  }
  function proposal(){
    const {base,trial,rule,alternative}=a;
    let title='',note='',action='',apply=null;
    const gap=base.gap;
    if(!gap){
      title='The full payment fits.';
      note='With these dates, your balance stays at or above zero without a split.'+
        (p.fee&&a.net?' A split would cost another '+fmt(p.fee)+'.':'')+
        (p.aid&&!p.exclude?' Try excluding the aid deposit to see what changes.':'');
      if(p.split){ action='Back to full payment';apply=()=>selectSplit(false); }
    }else if(base.end<0){
      title='Moving a date won’t cover it.';
      note='The full-payment plan ends '+fmt(-base.end)+' short, even after the last entry. Check for missing income or other aid before comparing dates.';
    }else if(!a.net || (!rule.ok && rule.reason==='early')){
      title='Check the earlier bills.';
      note='The balance first falls below zero on '+date(base.first.date)+'. '+(!a.net?'Tuition is already covered.':'Moving a tuition payment cannot change a bill that comes first.');
    }else if(rule.ok){
      const example='The '+fmt(p.fee)+' example fee is due with the first payment. ';
      if(!p.split || p.moved<rule.need){
        title='Could a split close the gap?';
        note='At least '+fmt(rule.need)+' would need to move to '+date(p.later)+' to keep your balance at or above zero. '+example;
        action='Try '+fmt(rule.need)+' later';
        apply=()=>{p.moved=rule.need;selectSplit(true)};
      }else{
        title='The split covers the gap.';
        note='Moving '+fmt(p.moved)+' to '+date(p.later)+' leaves '+fmt(trial.low)+' at the lowest point. '+
          (p.moved>rule.need?'The smallest amount that works is '+fmt(rule.need)+'. ':'This is the smallest amount that works. ')+
          'Confirm the date and fee with your school.';
        if(p.moved>rule.need){action='Test the minimum';apply=()=>{p.moved=rule.need;render()};}
      }
    }else if(alternative){
      title=date(p.later)+' is too soon.';
      note='Changing the amount alone won’t work. The first later date that could cover every bill is '+date(alternative.later)+', moving at least '+fmt(alternative.need)+' with a '+fmt(p.fee)+' fee. Ask if that date is possible.';
      action='Try '+date(alternative.later);
      apply=()=>{p.later=alternative.later;p.moved=alternative.need;selectSplit(true)};
    }else{
      title='A split alone won’t fix this.';
      note=base.end<p.fee?'Even the final balance cannot cover the '+fmt(p.fee)+' example fee.':'Moving the full tuition amount still leaves a gap. Check the other bills and ask about support.';
    }
    $('atitle').textContent=title;$('why').textContent=note;
    $('try').hidden=!apply;$('try').innerHTML=action+' '+iconArrow;$('try').onclick=apply;
  }
  function render(){
    a=Due.analyze(p);
    const c=a.current,rows=c.rows;
    const available=p.opening-p.reserve;
    points=[{key:'start',name:p.reserve?'Available cash':'Starting cash',source:'plan',amount:available,balance:available},...rows];
    $('ctitle').textContent=p.reserve?'Cash above your cushion':'Cash after each transaction';
    $('cushion').textContent=p.reserve?'Edit cushion · '+fmt(p.reserve):'Keep some cash aside';
    multiYear=new Set([...rows.map(r=>r.date),p.due,p.later,p.release,...(a.alternative?[a.alternative.later]:[])].map(d=>d.slice(0,4))).size>1;
    $('once').setAttribute('aria-pressed',String(!p.split));
    $('split').setAttribute('aria-pressed',String(p.split));
    $('split').disabled=!a.net;
    $('lag').hidden=!p.aid;
    $('delay').value=p.delay;$('delay').style.setProperty('--fill',p.delay/30*100+'%');$('delay').disabled=p.exclude;
    $('exclude').checked=p.exclude;
    const timing=p.delay?p.delay+(p.delay===1?' day late':' days late'):'On time';
    $('delay').setAttribute('aria-valuetext',timing);
    $('offset').textContent=p.exclude?'Excluded':timing;
    $('deposit').textContent=!a.arrival?'Deposit left out':fmt(p.aid)+' on '+date(a.arrival);
    $('mine').innerHTML=(personal?'Edit my plan':'Use my numbers')+' '+iconArrow;
    describe();ledger();compare();cutoff();proposal();
    drawPoint(c.lowest?points.indexOf(c.lowest):0);
  }
  function selectSplit(value){
    if(value && !p.moved) return planDialog(false,true);
    p.split=value;render();
  }
  const dlg=$('dialog'),form=$('form'),body=$('formBody');
  function show(title,html,saveFn,button='Save changes',removeFn){
    $('title').textContent=title;body.innerHTML=html;$('error').textContent='';
    $('save').textContent=saveFn?button:'Done';$('cancel').hidden=!saveFn;
    $('remove').hidden=!removeFn;
    $('remove').onclick=removeFn?()=>{removeFn();dlg.close()}:null;
    form.onsubmit=e=>{
      e.preventDefault();
      try {if(saveFn)saveFn(Object.fromEntries(new FormData(form)));dlg.close();}
      catch(err){$('error').textContent=err.message;}
    };
    dlg.showModal();dlg.scrollTop=0;
  }
  const money=(id,label,value)=>'<label class="field">'+label+'<input inputmode="decimal" maxlength="13" required name="'+id+'" value="'+(value===null?'':asInput(value))+'"></label>';
  const calendar=(id,label,value)=>'<label class="field">'+label+'<input type="date" min="1900-01-01" max="2199-12-31" required name="'+id+'" value="'+value+'"></label>';
  function commit(next){
    Due.validate(next);p=next;personal=true;render();
  }
  function planDialog(start=false,enable=false){
    const q=start?{...Due.sample(),opening:null,tuition:null,aid:0,credit:0,moved:0,fee:0,due:'',later:'',release:'',entries:[]}:p;
    const intro=start?'Start with a blank plan. Saving replaces the fictional entries. You can add rent, pay and other items next.':'Use amounts in Canadian dollars. Enter dates in any order. Only the later payment must come after the due date.';
    const info='<p class="helper">'+intro+'</p>';
    const html=info+'<div class="fields">'+money('opening','Starting cash',q.opening)+money('reserve','Keep aside',q.reserve)+calendar('due','Tuition due',q.due)+money('tuition','Tuition before credits',q.tuition)+money('credit','Credit already applied',q.credit)+
      money('aid','Cash aid expected',q.aid)+calendar('release','Expected deposit',q.release).replace('required','')+'</div>'+
      '<p class="helper">Money kept aside comes off starting cash. Only count a school credit if it already reduced the bill. Enter just the cash coming to your bank as aid. The delay slider applies to the expected deposit date.</p>'+
      '<h3>Possible split</h3><div class="fields">'+money('moved','Amount to pay later',q.moved)+calendar('later','Pay the rest on',q.later).replace('required','')+
      money('fee','Fee on first date',q.fee)+'<label class="check"><input type="checkbox" name="split" '+(q.split||enable?'checked':'')+'> Use the split</label></div>'+
      '<p class="helper">Leave the later date blank to model 14 days after tuition. Use zero for no fee. This calculator cannot arrange payments.</p>';
    show(start?'Use my numbers':'Edit the plan',html,v=>{
      const aid=Due.cents(v.aid);
      if(aid&&!v.release)throw Error('Add the date when cash aid is expected.');
      const next={...q,tuition:Due.cents(v.tuition),credit:Due.cents(v.credit),opening:Due.cents(v.opening),reserve:Due.cents(v.reserve),aid,
        due:v.due,release:v.release||v.due,moved:Due.cents(v.moved),fee:Due.cents(v.fee),later:v.later||Due.plus(v.due,14),split:!!v.split,
        delay:aid&&q.aid?q.delay:0,exclude:aid&&q.aid?q.exclude:false};
      commit(next);
    },start?'Create my plan':'Save plan');
  }
  function itemDialog(i){
    const edit=i!==undefined,q=edit?p.entries[i]:{name:'',amount:0,date:p.due};
    const html='<div class="fields"><label class="field wide">Name<input required maxlength="46" name="name" placeholder="e.g. Rent" value="'+esc(q.name)+'"></label>'+
      '<label class="field">Type<select name="direction"><option value="-1">Bill or expense</option><option value="1" '+(q.amount>0?'selected':'')+'>Income</option></select></label>'+
      money('amount','Amount (CAD)',edit?Math.abs(q.amount):null)+calendar('date','Date',q.date)+'</div>'+
      '<p class="helper">Use an amount above zero. The transaction type sets the sign.</p>';
    show(edit?'Edit transaction':'Add transaction',html,v=>{
      const next={name:v.name.trim(),date:v.date,amount:Due.cents(v.amount)*Number(v.direction)};
      const entries=p.entries.slice();entries[edit?i:entries.length]=next;
      commit({...p,entries});
    },edit?'Save item':'Add item',edit?()=>commit({...p,entries:p.entries.filter((_,j)=>i!==j)}):null);
  }
  function questions(){
    const pick=a.rule.ok && a.rule.need?{later:p.later,need:a.rule.need}:a.alternative;
    const lines=['Hi, I’m checking my tuition payment dates.'];
    if(net()) lines.push('My remaining tuition is '+fmt(net())+' CAD, due '+full(p.due)+'.');
    if(net()&&pick&&a.base.gap) lines.push('Could I pay '+fmt(net()-pick.need)+' on the due date and the remaining '+fmt(pick.need)+' on '+full(pick.later)+'? What fee would apply, and when would it be due?');
    else if(net()) lines.push('Are there payment options or emergency supports I could ask about?');
    if(p.aid||p.credit) lines.push('Could you confirm how much aid is applied to tuition, how much comes to my bank and when it should be available?');
    lines.push('Thanks for your help.');
    show('Questions for my school','<p class="helper">Review these questions before using them. No message is sent. This note leaves out your bank balance and other transactions.</p><textarea aria-label="Questions to review" readonly rows="9">'+esc(lines.join('\n\n'))+'</textarea>');
  }
  function explain(){
    const sum=sign=>p.entries.filter(r=>Math.sign(r.amount)===sign).reduce((s,r)=>s+r.amount,0);
    const calc=(label,value)=>'<div class="calc"><span>'+label+'</span><b>'+fmt(value)+'</b></div>';
    const lines=calc('Starting cash',p.opening)+(p.reserve?calc('Keep aside',-p.reserve):'')+calc('Cash aid counted',p.exclude?0:p.aid)+calc('Other income',sum(1))+calc('Other bills',sum(-1))+
      calc('Tuition after school credit',-net())+calc('Split fee',p.split?-p.fee:0)+calc('Final balance',a.current.end);
    show('Follow the money','<p>Starting cash comes before the first transaction. Each step adds one deposit or subtracts one bill. Negative balances show money still needed.</p><h3>Final balance · CAD</h3>'+lines+
      '<p>Paying in full leaves a low of <b>'+fmt(a.base.low)+'</b>. '+(a.trial?'With the example split, that low is <b>'+fmt(a.trial.low)+'</b>.':'')+'</p>'+
      '<p>The minimum to move is the largest cash gap from the first due date through the day before the second payment, including the fee. Moving money can’t fix an earlier or later shortfall.</p>'+
      '<p class="helper">A same-day deposit counts after bills. The chart spaces transactions equally. It does not model elapsed days, interest, overdrafts or school policy.</p>');
  }
  on('how',()=>show('How it works','<p>Use the example or start with the cash you have before the first bill. Pick any entry in the ledger to edit it.</p><p>Tap points on the chart or use the arrows to trace the balance. Coral stripes show a shortfall. A positive final balance can hide an earlier gap.</p><p>Choose a split to try paying less on the first date. Move the aid slider or leave out the deposit to test a delay.</p><p>This is a planning exercise. Confirm dates and fees with your school before relying on them. No account, upload, automatic save or payment is involved. Reloading clears your changes.</p>'));
  on('math',explain);on('ask',questions);
  on('cushion',()=>show('Leave room for surprises',
    '<p>Of your '+fmt(p.opening)+' in starting cash, how much should stay untouched? We’ll check every bill against the remaining amount.</p><div class="fields">'+money('reserve','Keep aside (CAD)',p.reserve)+'</div><p class="helper">This sets a planning target. No money moves. Enter 0 to remove the cushion.</p>',
    v=>{const next={...p,reserve:Due.cents(v.reserve)};Due.validate(next);p=next;render()},'Check the plan'));
  on('close',()=>dlg.close());on('cancel',()=>dlg.close());
  on('terms',()=>planDialog(false));on('edit',()=>planDialog(false));on('mine',()=>planDialog(!personal));
  on('once',()=>selectSplit(false));on('split',()=>selectSplit(true));
  on('prev',()=>drawPoint(index-1));on('next',()=>drawPoint(index+1));
  on('add',()=>itemDialog());
  on('reset',()=>show('Reset the example?','<p>This replaces the numbers in this tab with a fictional student’s budget. Your edits are not saved.</p>',()=>{p=Due.sample();personal=false;render()},'Reset example'));
  $('delay').addEventListener('input',e=>{p.delay=Number(e.target.value);render()});
  $('exclude').addEventListener('change',e=>{p.exclude=e.target.checked;render()});
  $('chart').addEventListener('click',e=>{const g=e.target.closest('g[data-index]');if(g)drawPoint(Number(g.dataset.index))});
  $('items').addEventListener('click',e=>{
    const btn=e.target.closest('.item');if(!btn)return;
    const r=points[Number(btn.dataset.i)];
    if(r.source==='item') itemDialog(r.i); else planDialog();
  });
  render();
  if(window.ResizeObserver) new ResizeObserver(()=>cashChart($('chart'),points,index,fmt,day)).observe($('chart'));
  else window.addEventListener('resize',()=>drawPoint(index));
})();
