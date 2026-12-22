/* Due First • all amounts are integer cents. No clock, browser or network here. */
'use strict';
const Due = (() => {
  const LIMIT = 999999999;
  const requireThat = (ok, msg) => { if (!ok) throw new Error(msg); };
  function cents(raw) {
    const text = String(raw).trim();
    requireThat(/^(?:\d{1,7}|\d{1,3}(?:,\d{3}){1,2})(?:\.\d{1,2})?$/.test(text),
      'Enter an amount such as 650 or 650.25, with up to seven digits before the decimal.');
    const [whole, part=''] = text.replace(/,/g,'').split('.');
    const result = Number(whole)*100 + Number(part.padEnd(2,'0'));
    requireThat(result <= LIMIT, 'The maximum is 9,999,999.99.');
    return result;
  }
  function validDay(s) {
    if (typeof s !== 'string' || !/^(19|20|21)\d\d-\d\d-\d\d$/.test(s)) return false;
    const d = new Date(s+'T00:00:00Z');
    return Number.isFinite(+d) && d.toISOString().slice(0,10) === s;
  }
  function plus(s,days) {
    requireThat(validDay(s) && Number.isInteger(days), 'Check the date.');
    const out = new Date(Date.parse(s+'T00:00:00Z')+days*86400000).toISOString().slice(0,10);
    requireThat(validDay(out),'Please keep all dates between 1900 and 2199.');
    return out;
  }
  const sample = () => ({
    opening:170000, reserve:0, tuition:240000, credit:0, due:'2027-01-08',
    aid:165000, release:'2027-01-20', delay:0, exclude:false,
    later:'2027-01-22', moved:120000, fee:3500, split:false,
    entries:[
      {name:'Books',date:'2027-01-04',amount:-18000},
      {name:'Transit pass',date:'2027-01-05',amount:-9000},
      {name:'Part-time pay',date:'2027-01-25',amount:36000},
      {name:'Rent',date:'2027-02-01',amount:-62000},
      {name:'Lab supplies',date:'2027-02-10',amount:-11000}
    ]
  });
  function validate(p) {
    const cash = n => Number.isSafeInteger(n) && n >= 0 && n <= LIMIT;
    requireThat(p && [p.opening,p.tuition,p.credit,p.fee,p.moved,p.aid].every(cash),'Enter non-negative amounts in cents.');
    requireThat(cash(p.reserve) && p.reserve <= p.opening, 'The amount kept aside cannot exceed your starting cash.');
    requireThat(p.tuition > 0, 'Tuition must be more than zero.');
    requireThat(p.credit <= p.tuition, 'A school credit cannot exceed this bill.');
    requireThat(p.moved <= p.tuition - p.credit,'The later amount cannot exceed unpaid tuition.');
    requireThat(!p.split || p.moved > 0, 'Enter how much tuition would move to the later date.');
    requireThat([p.due,p.later,p.release].every(validDay) && p.later > p.due,'Use valid dates and put the second payment after tuition is due.');
    requireThat(Number.isInteger(p.delay) && p.delay>=0 && p.delay<=30,'Use a delay of 0 to 30 days.');
    requireThat(typeof p.exclude === 'boolean' && typeof p.split === 'boolean','Invalid plan.');
    plus(p.release,30);
    requireThat(Array.isArray(p.entries) && p.entries.length<=60,'Use up to 60 additional transactions.');
    for(const row of p.entries) {
      requireThat(row && typeof row.name==='string' && row.name.trim().length>0 && row.name.length<=46 &&
        !/[\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069]/.test(row.name),'Use a short, single-line transaction name.');
      requireThat(validDay(row.date),'Check the transaction date.');
      requireThat(cash(Math.abs(row.amount)) && row.amount !== 0 && Number.isInteger(row.amount),'Enter a transaction above zero.');
    }
  }
  // Equal dates sort bills before deposits. The order within a group is stable.
  function walk(p, split, moved=p.moved, later=p.later) {
    const net = p.tuition - p.credit;
    const rows = p.entries.map((row,i)=>({...row,key:'item-'+i,source:'item',i}));
    rows.push({date:p.due,amount:-(net-(split?moved:0)+(split?p.fee:0)) || 0,
      key:'tuition',name:split?'First payment'+(p.fee?' + fee':''):(net?'Tuition':'Tuition covered'),source:'plan'});
    if(split) rows.push({date:later,amount:-moved || 0,key:'second',name:'Second payment',source:'plan'});
    if(p.aid && !p.exclude) rows.push({date:plus(p.release,p.delay),amount:p.aid,key:'aid',name:'Aid deposit',source:'plan'});
    rows.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:Number(a.amount>0)-Number(b.amount>0));
    let balance=p.opening-p.reserve,low=balance,first=null,lowest=null,clears=null;
    for(const row of rows) {
      balance+=row.amount;
      row.balance=balance;
      if(balance<low) { low=balance;lowest=row; }
      if(!first && balance<0) first=row;
      if(first && !clears && balance>=0) clears=row;
    }
    return {rows,low,first,lowest,clears,end:balance,gap:Math.max(0,-low)};
  }
  // With the fee included, each cent moved only raises balances in [due,later).
  // Before due and from later onward no choice of amount can help.
  function threshold(p,base,later) {
    let need=0,prior=p.opening-p.reserve;
    for (const row of base.rows) {
      if(row.date<later) prior=row.balance;
      if(row.date<p.due) {
        if(row.balance<0) return {ok:false,reason:'early',row};
      } else if(row.date>=later) {
        if(row.balance-p.fee<0) return {ok:false,reason:'late',row};
      } else {
        need=Math.max(need,p.fee-row.balance);
      }
    }
    // A later payment can itself create a new low, even if the date had no bills.
    if(prior < p.fee) return {ok:false,reason:'late',row:{date:later,key:'second'}};
    if(need>p.tuition-p.credit) return {ok:false,reason:'limit',need};
    return {ok:true,need};
  }
  function lastDeposit(p) {
    if (!p.aid) return {kind:'none'};
    // Remove the single cash deposit and find the first bill it must precede.
    // If adding the entire deposit then would still leave a later deficit,
    // changing its date alone can never balance the selected schedule.
    const stripped = walk({...p, exclude:true},p.split);
    if (!stripped.gap) return {kind:'optional'};
    if (stripped.gap>p.aid) return {kind:'insufficient',extra:stripped.gap-p.aid};
    const bill = stripped.first;
    if (bill.date==='1900-01-01') return {kind:'before',bill};
    const day=plus(bill.date,-1);
    const buffer=(Date.parse(day+'T00:00:00Z')-Date.parse(p.release+'T00:00:00Z'))/86400000;
    return {kind:'by',day,bill,buffer};
  }
  function analyze(p) {
    validate(p);
    const net=p.tuition-p.credit,base=walk(p,false);
    const trial=net && p.moved ? walk(p,true) : null;
    const current=p.split ? trial : base;
    const rule=threshold(p,base,p.later);
    let alternative=null;
    if(!rule.ok && rule.reason==='late' && net>0) {
      const dates = [...new Set(base.rows.filter(r=>r.amount>0 && r.date>=p.later &&
        r.date<'2199-12-31').map(r=>plus(r.date,1)))];
      for(const later of dates) {
        const alt=threshold(p,base,later);
        if(alt.ok && alt.need>0) { alternative={later,need:alt.need};break; }
      }
    }
    return {net,base,trial,current,rule,alternative,deadline:lastDeposit(p),arrival:p.exclude||!p.aid ? null:plus(p.release,p.delay)};
  }
  return Object.freeze({cents,validDay,plus,sample,analyze,validate});
})();
if (typeof module !== 'undefined') module.exports = Due;
