const el=id=>document.getElementById(id);
const form=el('authoring');let generation=0,draftId;
function node(tag,text){const n=document.createElement(tag);n.textContent=text;return n}
function image(src,alt){const img=new Image();img.alt=alt;img.className='page-photo';img.src=src;return img}
async function request(params={},payload,method='POST'){
 const r=await fetch('/.netlify/functions/dates?'+new URLSearchParams({action:'scrap',...params}),{cache:'no-store',...(payload?{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}:{})});
 if(r.status===401){el('loginLink').hidden=false;throw Error('Sign in to see your shared memories.')}
 if(!r.ok)throw Error(await r.json().catch(()=> 'Could not load the scrapbook.'));
 return r.json()
}
function date(day){return new Date(day+'T12:00:00').toLocaleDateString(undefined,{dateStyle:'long'})}
function entry(item){const article=node('article','');article.append(node('small',item.author+' · '+new Date(item.time).toLocaleDateString()));if(item.photo)article.append(image(item.photo,'Additional date photo'));if(item.comment)article.append(node('p',item.comment));return article}
async function render(){
 const token=++generation,id=location.hash.slice(1);
 el('openMemory').hidden=true;el('gallery').replaceChildren();el('page').hidden=true;el('loginLink').hidden=true;el('status').textContent='Opening scrapbook…';el('feedback').textContent='';form.reset();draftId=crypto.randomUUID();
 try{
 if(!id){const pages=await request();if(token!==generation)return;el('openMemory').hidden=false;el('status').textContent=pages.length?'':'Tap + to create a memory, or add a completed ticket from its stub.';
 for(const item of pages.sort((a,b)=>b.day.localeCompare(a.day))){const link=node('a','');link.className='panel page-link';link.href='#'+item.id;link.append(node('small',date(item.day)+' · '+item.mode),node('h2',item.title));el('gallery').append(link);if(item.hasCover)request({id:item.id,cover:'1'}).then(src=>{if(src&&link.isConnected)link.prepend(image(src,'Cover photo'))}).catch(()=>{})}return}
 const page=await request({id});if(token!==generation)return;
 const remove=el('deletePage');remove.disabled=false;
 remove.onclick=async()=>{
 if(!confirm('Permanently delete “'+page.title+'” for both of you, including its scrapbook photos and comments?'))return;
 remove.disabled=true;
 try{await request({id},{},'DELETE');if(token===generation)location.hash=''}
 catch(e){if(token===generation){el('feedback').textContent=e.message;remove.disabled=false}}
 };
 const story=el('story'),t=page.ticket;story.replaceChildren(node('small',date(page.day)+' · '+(t?.mode||'Memory')),node('h2',page.title));
 if(page.kind==='memory'){if(page.photo)story.append(image(page.photo,'Cover photo'));if(page.caption)story.append(node('p',page.caption))}else{
 if(t.caption)story.append(node('p',t.caption));
 t.ideas.forEach((idea,i)=>{const part=node('article','');part.append(node('small',['Opening act','Main event','Sweet ending'][i]),node('p',idea));if(t.budget?.costs)part.append(node('p',t.budget.costs[i]?'Allowance: $'+(t.budget.costs[i]/100).toFixed(2):'Free'));if(t.photos[i])part.append(image(t.photos[i],'Photo for '+['opening act','main event','sweet ending'][i]));story.append(part)}); }
 el('entries').replaceChildren();el('page').hidden=false;
 const items=(await Promise.all(page.entries.map(key=>request({id,entry:key})))).filter(Boolean);if(token!==generation)return;
 el('entries').replaceChildren(...items.sort((a,b)=>a.time-b.time).map(entry));el('status').textContent=''
 }catch(e){if(token===generation)el('status').textContent=e.message}
}
async function photoData(file){if(!file)return '';const url=URL.createObjectURL(file);try{const img=new Image();img.src=url;await img.decode();const ratio=Math.min(1,1000/Math.max(img.width,img.height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.width*ratio));canvas.height=Math.max(1,Math.round(img.height*ratio));canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);return canvas.toDataURL('image/jpeg',0.7)}finally{URL.revokeObjectURL(url)}}
form.oninput=()=>{draftId=crypto.randomUUID()};
form.onsubmit=async e=>{e.preventDefault();const button=form.querySelector('button'),token=generation,id=location.hash.slice(1);button.disabled=true;
 try{const comment=form.elements.comment.value.trim(),file=form.elements.photo.files[0],entryId=draftId;if(!comment&&!file)throw Error('Choose a photo or write a comment first.');const photo=await photoData(file);await request({id},{comment,photo,entryId});if(token===generation)await render()}
 catch(e){if(token===generation)el('feedback').textContent=e.message}finally{button.disabled=false}};
window.addEventListener('hashchange',render);render();
const newForm=el('newForm');let newId=crypto.randomUUID();function resetDay(){const now=new Date();newForm.elements.day.value=new Date(+now-now.getTimezoneOffset()*60000).toISOString().slice(0,10)}resetDay();
newForm.onsubmit=async event=>{
 event.preventDefault();const button=newForm.querySelector('button');button.disabled=true;el('newStatus').textContent='Saving memory…';
 try{const {title,day,caption,photo}=newForm.elements;const id=newId;const data={kind:'memory',title:title.value.trim(),day:day.value,caption:caption.value.trim(),photo:await photoData(photo.files[0])};if(!data.title)throw Error('Give the page a title.');await request({id},data,'PUT');newId=crypto.randomUUID();newForm.reset();resetDay();el('newStatus').textContent='';el('newMemory').close();location.hash=id}
 catch(e){el('newStatus').textContent=e.message}finally{button.disabled=false}
};
el('openMemory').onclick=()=>{el('newMemory').showModal();newForm.elements.namedItem('title').focus()};
el('closeMemory').onclick=()=>el('newMemory').close();
