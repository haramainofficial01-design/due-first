'use strict';
const {test}=require('node:test'), assert=require('node:assert/strict');
const D=require('./core.js');
const run=(opts={})=>D.analyze({...D.sample(),...opts});
const small={...D.sample(),opening:11,tuition:20,credit:0,moved:10,fee:1,aid:25,entries:[]};
test('fictional January example',()=>{
 const {base,trial,rule,current,deadline}=run();
 assert.equal(base,current);assert.equal(base.gap,97000);assert.equal(base.end,31000);
 assert.equal(base.first.date,'2027-01-08');assert.equal(base.clears.date,'2027-01-20');
 assert.equal(trial.low,19500);assert.equal(trial.end,27500);
 assert.deepEqual(rule,{ok:true,need:100500});
 assert.equal(deadline.day,'2027-01-07');
 assert.equal(run({split:true}).deadline.buffer,1);
});
test('one cent less than the threshold fails',()=>{
 assert.equal(run({split:true,moved:100500}).current.low,0);
 assert.equal(run({split:true,moved:100499}).current.low,-1);
});
test('delay moves the bottleneck and finds the first workable later day',()=>{
 for(const delay of [2,5]){
  const r=run({split:true,delay});
  assert.equal(r.current.first.date,'2027-01-22');
  assert.equal(r.current.gap,100500);assert.equal(r.rule.ok,false);
  assert.deepEqual(r.alternative,{need:100500,later:D.plus('2027-01-21',delay)});
  assert.equal(run({split:true,delay,later:r.alternative.later,moved:r.alternative.need}).current.low,0);
 }
});
test('bills precede deposits even when the input order is reversed',()=>{
 const q={...small,release:small.later,entries:[{amount:22,name:'Pay',date:small.later},{amount:-1,name:'Snack',date:small.later}]};
 const r=run({...q,split:true});
 assert.equal(r.current.low,-11);assert.equal(r.rule.ok,false);assert.equal(r.deadline.day,'2027-01-21');
 assert.equal(r.current.rows.filter(row=>row.date===small.later)[0].name,'Snack');
});
test('the second payment can be the lowest point on an otherwise empty date',()=>{
 const r=run({...small,release:'2027-01-23',split:true});
 assert.equal(r.rule.ok,false);assert.equal(r.current.low,-10);
 assert.equal(r.alternative.later,'2027-01-24');
});
test('a cushion leaves real cash untouched and raises the split threshold',()=>{
 const a=run({reserve:10000,split:true});
 assert.equal(a.rule.need,110500);assert.equal(a.current.low,9500);
 assert.equal(a.current.end,17500);assert.equal(a.base.gap,107000);
 assert.throws(()=>run({reserve:170001}));
});
test('school credit reduces just tuition, no duplicate cash',()=>{
 const result=run({credit:100000,aid:65000});
 assert.equal(result.net,140000);assert.equal(result.base.end,31000);assert.equal(result.base.low,3000);
 assert.equal(run({credit:240000,moved:0}).trial,null);
 assert.throws(()=>run({credit:240001,moved:0}));
});
test('excluding uncertain deposits or missing aid',()=>{
 const q=run({exclude:true});assert.equal(q.arrival,null);assert.equal(q.base.end,-134000);assert.equal(q.alternative,null);
 assert.equal(run({aid:0}).deadline.kind,'none');
 assert.equal(run({aid:1}).deadline.kind,'insufficient');
 assert.equal(run({opening:400000}).deadline.kind,'optional');
});
test('preserves earlier deficits, a split cannot move the rent',()=>{
 const q=run({...small,entries:[{name:'Rent',amount:-13,date:'2027-01-03'}]});
 assert.equal(q.rule.reason,'early');assert.equal(q.alternative,null);
});
test('tuition cap, impossible fee, zero balance and move entire bill',()=>{
 assert.equal(run({...small,opening:0,fee:1}).rule.reason,'limit');
 const z=run({...small,opening:1,split:true,moved:20});assert.equal(z.current.low,0);assert.equal(z.rule.need,20);
 assert.equal(run({...small,fee:50}).alternative,null);
});
test('exact cents, Canadian comma formatting and validation',()=>{
 for(const [n,out] of [['0',0],['0.02',2],['0.29',29],[' 100.1 ',10010],['9,999,999.99',999999999],['325,000',32500000]])assert.equal(D.cents(n),out);
 for(const bad of ['0.123','1e3','1 009','$100','10,2','-42','NaN','','1.','2,000,000,000','10000000.00',null])assert.throws(()=>D.cents(bad));
});
test('date arithmetic independent of local zone and daylight time',()=>{
 assert.equal(D.plus('2028-02-28',1),'2028-02-29');assert.equal(D.plus('2028-03-01',-1),'2028-02-29');
 assert.equal(D.plus('2026-12-31',1),'2027-01-01');assert.equal(D.plus('2026-03-08',1),'2026-03-09');
 assert.equal(D.validDay('2027-02-29'),false);assert.equal(D.validDay('2026-1-01'),false);
 assert.throws(()=>D.plus('2199-12-31',1));assert.throws(()=>run({later:D.sample().due}));
});
test('rejects invalid amounts, labels, collections and dates without changing input',()=>{
 const obj=D.sample(),old=JSON.stringify(obj);D.analyze(obj);assert.equal(JSON.stringify(obj),old);
 for (const bad of [{entries:[{date:'2027-01-01',amount:-1,name:' '}]},{entries:Array(61).fill(obj.entries[0])},{entries:[null]},{credit:-1},{delay:31},{opening:1.2},{split:true,moved:0},{tuition:0},{moved:1e6},{aid:NaN},{due:'2027-02-30'},{exclude:'true'}])assert.throws(()=>run(bad));
});
/* Independent daily ledger. It combines debits and credits separately, sees
   no transaction sort order and does not call any planner helper. */
function oracle(p,moving=null,later=p.later,release=p.release){
 const byDay=new Map();
 function add(day,n){
   let d=byDay.get(day)||[0,0];d[n>0?1:0]+=n;byDay.set(day,d);
 }
 p.entries.forEach(r=>add(r.date,r.amount));
 add(p.due,-p.tuition+p.credit+(moving===null?0:moving-p.fee));
 if(moving!==null)add(later,-moving);
 if(!p.exclude)add(release,p.aid);
 let balance=p.opening-p.reserve,low=balance;
 for(const d of [...byDay.keys()].sort()){
   const [debits,deposits]=byDay.get(d);balance+=debits;low=Math.min(balance,low);balance+=deposits;
 }
 return {low,end:balance};
}
test('1,200 seeded plans vs independent day buckets and every possible amount',()=>{
 let seed=300122,rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n};
 const dt=i=>'2027-01-'+String(i).padStart(2,'0');
 for(let i=0;i<1200;i++){
   const tuition=rand(32)+1,credit=rand(tuition);
   const p={...small,tuition,credit,moved:1+rand(tuition-credit),opening:rand(46),fee:rand(8),due:dt(5),later:dt(rand(6)+6),
     release:dt(2+rand(15)),aid:rand(44),exclude:rand(7)===0,split:rand(2)===1,
     entries:Array.from({length:rand(6)},()=>({date:dt(2+rand(15)),name:'Test',amount:(rand(12)+1)*(rand(5)<3?-1:1)}))};
   p.reserve=rand(p.opening+1);
   const r=D.analyze(p),base=oracle(p),split=oracle(p,p.moved);
   assert.equal(r.base.low,base.low);assert.equal(r.trial.low,split.low);assert.equal(r.trial.end,split.end);
   const brute=later=>{for(let moved=1;moved<=tuition-credit;moved++)if(oracle(p,moved,later).low>=0)return moved;return null};
   const first=brute(p.later);
   assert.equal(r.rule.ok,first!==null,JSON.stringify(p));if(first!==null)assert.equal(Math.max(1,r.rule.need),first);
   if(first===null&&base.low<0){
     let next=null;
     for(let d=Number(p.later.slice(-2))+1;d<=17;d++){const need=brute(dt(d));if(need!==null){next={later:dt(d),need};break;}}
     assert.deepEqual(r.alternative,next,JSON.stringify(p));
   }
   if(p.aid){
     for (let n=1;n<=17;n++){
       const oracleFits=oracle({...p,exclude:false},p.split?p.moved:null,p.later,dt(n)).low>=0;
       const forecast=r.deadline.kind==='optional'||(r.deadline.kind==='by'&&dt(n)<=r.deadline.day);
       assert.equal(forecast,oracleFits,JSON.stringify(p));
     }
   }
 }
});
