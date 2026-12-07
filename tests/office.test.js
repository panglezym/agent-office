const test=require('node:test'),a=require('node:assert/strict'),O=require('../web/engine'),{propose}=require('../cli'),{spawnSync}=require('node:child_process');
const brief=require('../examples/brief.json'),corrected=require('../examples/corrected.json');
test('hold an incorrect refund extraction',()=>{
  const r=O.run(brief);a.equal(r.ready,false);
  a.equal(r.map.refund.expected,2500);a.equal(r.map.net.observed,19100);
  a.equal(r.map.review.observed,'Hold');a.match(r.map.memo.observed,/Withheld/);
});
test('correcting a claim reruns exactly its dependents',()=>{
  const old=O.run(brief),r=O.run(corrected,old);
  a.deepEqual(r.executed,['refund','net','review','memo']);a.deepEqual(r.reused,['brief','source','paid','target']);
  a.equal(r.map.paid,old.map.paid);a.equal(old.map.refund.observed,700);
  a.equal(r.map.net.observed,17300);a.match(r.map.memo.observed,/\$700 below target/);
  a.deepEqual(r.trace,O.run(corrected).trace);
});
test('target edits leave reconciliation intact',()=>{
  const r=O.run({...corrected,target:17000},O.run(corrected));
  a.deepEqual(r.executed,['target','memo']);a.match(r.map.memo.observed,/\$300 above/);
});
test('source changes invalidate readers and their descendants',()=>{
  const r=O.run({...brief,source:'Revised ledger'},O.run(brief));
  a.deepEqual(r.reused,['brief','target']);
});
test('offsetting mistakes still stop delivery',()=>{
  const r=O.run({...brief,paid:18000});
  a.equal(r.map.net.observed,17300);a.equal(r.ready,false);
});
test('round-trip history recalculates the same events and reuse sets',()=>{
  const first=O.run(brief),next=O.run(corrected,first);
  const history=JSON.parse(JSON.stringify(O.history([first,next])));
  a.deepEqual(O.replay(history),[first,next]);
  a.throws(()=>O.replay({...history,briefs:[]}));
  a.throws(()=>O.run(corrected,structuredClone(first)));
  a.ok(Object.isFrozen(first.brief.orders[0]));
});
test('invalid or duplicate orders fail before execution',()=>{
  for(const orders of [[],[brief.orders[0],brief.orders[0]],[{id:'x',paid:10,refund:11}]])a.throws(()=>O.run({...brief,orders}));
  a.throws(()=>O.run({...brief,paid:'500'}));
});
test('adapter is allowed to propose only numbers and review still runs',()=>{
  const proposed=propose(brief,'examples/worker.js');
  a.deepEqual(proposed,corrected);a.equal(O.run(proposed).ready,true);
  a.throws(()=>propose(brief,'examples/does-not-exist.js'));
});
test('CLI distinguishes hold, malformed and cleared workflows',()=>{
  const run=(...args)=>spawnSync(process.execPath,['cli.js',...args],{encoding:'utf8'});
  a.equal(run('examples/brief.json').status,2);a.equal(run('README.md').status,1);
  const res=run('examples/brief.json','--revise','examples/corrected.json');
  a.equal(res.status,0);a.deepEqual(JSON.parse(res.stdout),O.run(corrected).trace);
});
test('every parent precedes its child and has a stable ID',()=>{
  const seen=new Set();
  for(const e of O.run(brief).trace.events){
    a.ok(e.parents.every(id=>seen.has(id)));a.ok(!seen.has(e.id));seen.add(e.id);
  }
});
