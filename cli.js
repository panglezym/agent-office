#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),Office=require('./web/engine'),{spawnSync}=require('node:child_process');
function propose(raw,program){
  const brief=Office.validate(raw);
  const prompt={task:'Sum paid and refund independently across these rows. Return JSON with integer fields paid and refund.',orders:brief.orders};
  const proc=spawnSync(process.execPath,[program],{input:JSON.stringify(prompt),encoding:'utf8',timeout:30000,maxBuffer:1024*1024,shell:false});
  if(proc.error||proc.status!==0)throw Error('Extraction adapter failed or exceeded its limit.');
  const values=JSON.parse(proc.stdout);
  return Office.validate({...brief,paid:values.paid,refund:values.refund});
}
function main(args){
  const [file,mode,arg]=args;
  if(!file||args.length>3||mode&&!['--revise','--extract','--history'].includes(mode))throw Error('Usage: node cli.js brief.json [--revise next.json | --extract trusted.js | --history]');
  const read=path=>JSON.parse(fs.readFileSync(path,'utf8'));
  const input=read(file);
  const runs=mode==='--history'?Office.replay(input):[Office.run(input)];
  if(mode==='--revise'||mode==='--extract')runs.push(Office.run(mode==='--revise'?read(arg):propose(input,arg),runs[0]));
  const current=runs.at(-1);
  console.error(JSON.stringify({executed:current.executed,reused:current.reused,ready:current.ready}));
  console.log(JSON.stringify(current.trace,null,2));
  return current.ready?0:2;
}
if(require.main===module){try{process.exitCode=main(process.argv.slice(2));}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={propose};
