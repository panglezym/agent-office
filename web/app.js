const sample=JSON.parse($('sampleData').textContent);
let runs=[],index=0,selected,timer;
const current=()=>runs[index];
const fmt=(id,val)=>typeof val==='number'?Office.money(val):String(val);
function stop(){clearInterval(timer);timer=null;$('replay').textContent='▶ Replay';}
function select(i){
  stop();error();index=i;
  const r=current();
  selected=r.trace.events.find(e=>'expected' in e&&e.expected!==e.observed)?.id||'memo';
  $('version').innerHTML=runs.map((run,n)=>'<option value="'+n+'">'+(n+1)+' · '+(run.ready?'Cleared':'On hold')+'</option>').join('');
  $('version').value=String(i);
  $('editor').hidden=true;$('board').hidden=false;$('edit').disabled=i!==runs.length-1;
  paint();
}
function paint(){
  const r=current(),ev=r.map[selected];
  $('title').textContent=r.brief.task;
  $('summary').textContent=r.executed.length+' executed · '+r.reused.length+' reused · '+r.trace.events.length+' steps';
  $('status').textContent=r.ready?'Ready for review':'Delivery on hold';
  $('status').className='pill '+(r.ready?'good':'bad');
  $('steps').innerHTML=r.trace.events.map((e,i)=>{
    const bad='expected' in e&&e.observed!==e.expected;
    const held=e.id==='memo'&&!r.ready;
    return '<button data-step="'+e.id+'" class="step '+(bad?'flag ':'')+(selected===e.id?'active':'')+'"><small>'+String(i+1).padStart(2,'0')+'</small><span>'+e.name+'</span><span class="pill '+(bad?'bad':held?'warn':r.reused.includes(e.id)?'':'good')+'">'+(bad?'Check':held?'Held':r.reused.includes(e.id)?'Reused':'Done')+'</span></button>';
  }).join('');
  const issue='expected' in ev&&ev.expected!==ev.observed;
  const outgoing=r.trace.events.filter(e=>e.parents.includes(ev.id));
  const refs=ids=>ids.map(id=>'<button data-step="'+id+'">'+r.map[id].name+'</button>').join('')||'<small>None</small>';
  const field=(label,v,cls)=>'<div class="'+cls+'"><span class="label">'+label+'</span><b class="'+(String(v).length>14?'long':'num')+'">'+esc(fmt(ev.id,v))+'</b></div>';
  const details='<details><summary>Inspect '+r.brief.orders.length+' source orders</summary><p>'+esc(r.brief.source)+'</p><div class="scroll"><table><thead><tr><th>Order</th><th>Paid</th><th>Refund</th></tr></thead><tbody>'+r.brief.orders.map(o=>'<tr><td>'+esc(o.id)+'</td><td>'+Office.money(o.paid)+'</td><td>'+Office.money(o.refund)+'</td></tr>').join('')+'</tbody></table></div></details>';
  const fix=issue&&['paid','refund'].includes(ev.id)&&index===runs.length-1;
  $('detail').innerHTML='<div class="spread"><span class="label">'+ev.kind+' / '+(r.reused.includes(ev.id)?'Reused':'Executed')+'</span><span class="pill '+(issue?'bad':'good')+'">'+(issue?'Mismatch':'Recorded')+'</span></div><h2>'+ev.name+'</h2>'+
    ('expected' in ev?'<div class="values">'+field('Expected',ev.expected,'soft')+field('Observed',ev.observed,issue?'negative':'positive')+'</div>':field('Output',ev.observed,'box soft'))+
    '<p class="desc">'+esc(ev.note)+'</p>'+(fix?'<button class="primary" id="fix">Use '+Office.money(ev.expected)+' and rerun</button>':'')+
    (['source','paid','refund'].includes(ev.id)?details:'')+
    '<div class="rule stack"><div class="group"><small>From</small>'+refs(ev.parents)+'</div><div class="group"><small>Next</small>'+refs(outgoing.map(e=>e.id))+'</div></div>';
  $('memo').textContent=r.map.memo.observed;
  $('draft').disabled=!r.ready;
  if(fix)$('fix').onclick=guard(()=>revise({...r.brief,[ev.id]:ev.expected}));
}
function revise(input){
  if(runs.length>=40)throw Error('History is full. Save it before starting another brief.');
  const next=Office.run(input,runs.at(-1));
  if(!next.executed.length)throw Error('No input changed.');
  const history=Office.history([...runs,next]);
  if(new TextEncoder().encode(JSON.stringify(history,null,2)).length>1048500)throw Error('History would exceed the import limit. Save it and start a new brief.');
  runs.push(next);select(runs.length-1);
}
$('board').onclick=e=>{const b=e.target.closest('[data-step]');if(!b)return;stop();selected=b.dataset.step;paint();if(matchMedia('(max-width:820px)').matches)$('detail').scrollIntoView({block:'start'});};
$('version').onchange=()=>select(Number($('version').value));
$('edit').onclick=()=>{
  stop();const b=current().brief;
  for(const k of ['task','paid','refund','target'])$(k).value=b[k];
  $('citation').value=b.source;$('orders').value=JSON.stringify(b.orders,null,2);
  $('editor').hidden=false;$('board').hidden=true;
};
$('apply').onclick=guard(()=>revise({schema:sample.schema,task:$('task').value,source:$('citation').value,
  orders:JSON.parse($('orders').value),paid:$('paid').valueAsNumber,refund:$('refund').valueAsNumber,target:$('target').valueAsNumber}));
$('cancel').onclick=()=>select(index);
$('draft').onclick=()=>{if(current().ready)download('sales-update.txt',current().map.memo.observed);};
$('export').onclick=()=>download('office-trace.json',current().trace);
$('save').onclick=()=>download('office-history.json',Office.history(runs));
$('action').onclick=()=>$('file').click();
function replace(next){
  if(runs.length&&(runs.length>1||JSON.stringify(current().brief)!==JSON.stringify(sample))&&!confirm('Replace the current session? Export history first to keep these runs.'))return;
  runs=next;select(next.length-1);
}
fileInput('file',text=>{
  const data=JSON.parse(text);
  const next=data.schema==='agent-office/history-v1'?Office.replay(data):[Office.run(data)];
  if(new TextEncoder().encode(JSON.stringify(Office.history(next),null,2)).length>1048500)throw Error('History is too large to round-trip.');
  replace(next);
});
$('sample').onclick=()=>replace([Office.run(sample)]);
$('replay').onclick=()=>{
  if(timer){stop();return;}
  select(index);const ids=current().trace.events.map(x=>x.id);let i=0;
  selected=ids[0];paint();$('replay').textContent='Ⅱ Pause';
  timer=setInterval(()=>{selected=ids[++i];paint();if(i===ids.length-1)stop();},1200);
};
replace([Office.run(sample)]);
