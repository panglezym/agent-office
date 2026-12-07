'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
function error(text=''){$('error').textContent=text;$('error').hidden=!text;}
function guard(fn){return async(...args)=>{try{error();await fn(...args);}catch(e){error(e.message||'Operation failed. Check your input.');}};}
function download(name,data){
  const link=document.createElement('a'),raw=typeof data==='string'?data:JSON.stringify(data,null,2)+'\n';
  link.href=URL.createObjectURL(new Blob([raw],{type:name.endsWith('.json')?'application/json':'text/plain;charset=utf-8'}));
  link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1200);
}
function fileInput(id,fn){
  $(id).onchange=guard(async()=>{const file=$(id).files[0];$(id).value='';if(!file)return;
    if(file.size>1024*1024)throw Error('Choose a file up to 1 MiB.');
    await fn((await file.text()).replace(/^\uFEFF/,''));});
}
$('theme').onclick=()=>document.documentElement.classList.toggle('dark');
