const form=document.querySelector('#entry'), fields=form.elements;
const statusLine=document.querySelector('#status'),drawLink=document.querySelector('#draw');
let ideas=[];
async function request(method='GET',payload){
 const response=await fetch('/.netlify/functions/dates?action=jar',{method,cache:'no-store',...(payload?{headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}:{})});
 if(response.status===401)throw Error('Sign in from Settings on Scratch-Off Date, then reopen the jar.');
 if(!response.ok)throw Error('Could not update the jar. Try again.');
 return response.json()
}
function render(){
 const matches=ideas.filter(item=>item.mode===fields.mode.value);
 document.querySelector('#count').textContent=matches.length+' '+fields.mode.value+' idea'+(matches.length===1?'':'s');
 drawLink.hidden=!matches.length;drawLink.style.display=matches.length?'inline-block':'none';drawLink.href='./?jar='+fields.mode.value;drawLink.textContent='Draw a '+fields.mode.value+' ticket';
 const list=document.querySelector('#list');list.replaceChildren();
 for(const item of matches){const card=document.createElement('article'),meta=document.createElement('small'),text=document.createElement('p'),remove=document.createElement('button');
 meta.textContent=(item.section==='First bite'?'Opening act':item.section)+' · Picked by '+item.picker;text.textContent=item.idea;remove.textContent='Remove idea';
 remove.onclick=async()=>{if(!confirm('Remove this idea from future draws?'))return;remove.disabled=true;try{await request('DELETE',{id:item.id});ideas=ideas.filter(i=>i.id!==item.id);render()}catch(e){statusLine.textContent=e.message;remove.disabled=false}};
 card.append(meta,text,remove);list.append(card)}
}
fields.mode.onchange=render;
form.onsubmit=async e=>{e.preventDefault();const data=Object.fromEntries(new FormData(form));data.idea=data.idea.trim();if(!data.idea){fields.idea.focus();return}inputs.disabled=true;
 try{const item=await request('POST',data);ideas.push(item);fields.idea.value='';statusLine.textContent='Added to your shared jar.';render()}catch(e){statusLine.textContent=e.message}finally{inputs.disabled=false}};
request().then(items=>{ideas=items;inputs.disabled=false;statusLine.textContent='';render()}).catch(e=>{statusLine.textContent=e.message;drawLink.style.display='none'});
