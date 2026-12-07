'use strict';
const Office=(()=>{
  const money=n=>(n<0?'-':'')+'$'+Math.abs(n).toLocaleString('en-US');
  const amount=n=>Number.isSafeInteger(n)&&n>=0&&n<=1e12;
  const text=(s,n)=>typeof s==='string'&&s.trim().length&&s.length<=n&&!/[\u0000-\u001f]/.test(s);
  const requireValue=(x,msg)=>{if(!x)throw Error(msg);};
  function validate(input){
    requireValue(input&&input.schema==='agent-office/brief-v1'&&text(input.task,180)&&text(input.source,300),'Use a valid task and source reference.');
    requireValue(Array.isArray(input.orders)&&input.orders.length>=1&&input.orders.length<=1000,'Include 1–1,000 source orders.');
    const ids=new Set();
    const orders=input.orders.map(r=>{
      requireValue(r&&text(r.id,48)&&!ids.has(r.id)&&amount(r.paid)&&amount(r.refund)&&r.refund<=r.paid,'Invalid order, duplicate ID or impossible refund.');
      ids.add(r.id);return {id:r.id,paid:r.paid,refund:r.refund};
    });
    requireValue(['paid','refund','target'].every(k=>amount(input[k])),'Enter nonnegative whole USD amounts up to one trillion.');
    const totals=sums(orders);
    requireValue(amount(totals.paid)&&amount(totals.refund),'Aggregated amounts exceed the supported range.');
    return {schema:input.schema,task:input.task.trim(),source:input.source.trim(),orders,paid:input.paid,refund:input.refund,target:input.target};
  }
  function sums(orders){return orders.reduce((s,r)=>({paid:s.paid+r.paid,refund:s.refund+r.refund}),{paid:0,refund:0});}
  const steps=[
    ['brief','Read assignment','Lead',[],['task'],b=>({observed:b.task,note:'Define the deliverable and assign the handoffs.'})],
    ['source','Collect source rows','Research',[],['orders','source'],b=>({observed:b.orders.length+' orders',note:b.source})],
    ['paid','Check payments','Research',['source'],['paid'],b=>({observed:b.paid,expected:sums(b.orders).paid,note:'Compare reported payments with the source rows.'})],
    ['refund','Check refunds','Research',['source'],['refund'],b=>({observed:b.refund,expected:sums(b.orders).refund,note:'Recompute refunds independently from the order rows.'})],
    ['target','Confirm target','Planning',[],['target'],b=>({observed:b.target,note:'The target comes from the brief. No independent target check is available.'})],
    ['net','Calculate net sales','Analyst',['paid','refund'],[],(_,r)=>({observed:r.paid.observed-r.refund.observed,note:'Subtract reported refunds from reported payments.'})],
    ['review','Reconcile figures','Reviewer',['net','paid','refund'],[],(_,r)=>({
      observed:r.paid.expected===r.paid.observed&&r.refund.expected===r.refund.observed&&r.net.observed===r.paid.expected-r.refund.expected?'Clear':'Hold',
      expected:'Clear',note:'Check both components independently. Matching net sales alone can conceal offsetting errors.'})],
    ['memo','Prepare handoff','Writer',['brief','net','review','target','source'],[],(_,r)=>{
      const gap=r.net.observed-r.target.observed;
      const status=gap===0?'on target':money(Math.abs(gap))+(gap>0?' above target':' below target');
      return {observed:r.review.observed==='Clear'?r.brief.observed+'\n\nNet sales were '+money(r.net.observed)+', '+status+'.\nSource: '+r.source.note:'Withheld pending reconciliation.',
        note:'A cleared report is a local text draft. Nothing is sent or published.'};
    }]
  ];
  const trusted=new WeakSet();
  function run(input,previous){
    const b=validate(input),map={},changed=new Set(),events=[],reused=[];
    if(previous)requireValue(trusted.has(previous),'Rebuild the previous run from its brief first.');
    for(const [id,name,kind,parents,keys,execute] of steps){
      const dirty=!previous||keys.some(k=>JSON.stringify(previous.brief[k])!==JSON.stringify(b[k]))||parents.some(k=>changed.has(k));
      if(dirty){
        map[id]={id,name,kind,parents:[...parents],...execute(b,map)};changed.add(id);
      }else{map[id]=previous.map[id];reused.push(id);}
      events.push(map[id]);
    }
    const trace={schema:'agent-autopsy/v1',title:b.task,events};
    const result={brief:b,trace,map,executed:[...changed],reused,ready:map.review.observed==='Clear'};
    function freeze(obj){if(obj&&typeof obj==='object'&&!Object.isFrozen(obj)){for(const v of Object.values(obj))freeze(v);Object.freeze(obj);}return obj;}
    trusted.add(result);return freeze(result);
  }
  function replay(input){
    requireValue(input&&input.schema==='agent-office/history-v1'&&Array.isArray(input.briefs)&&input.briefs.length>0&&input.briefs.length<=40,'Expected a history of 1–40 briefs.');
    const runs=[];for(const brief of input.briefs)runs.push(run(brief,runs.at(-1)));return runs;
  }
  function history(runs){return {schema:'agent-office/history-v1',briefs:runs.map(r=>r.brief)};}
  return {run,replay,history,validate,sums,money};
})();
if(typeof module!=='undefined')module.exports=Office;
