import {getStore} from '@netlify/blobs';
import {getUser} from '@netlify/identity';
function reply(data,status=200,headers={}){return Response.json(data,{status,headers:{'Cache-Control':'no-store',...headers}})}
const validId=s=>typeof s==='string'&&/^[a-f0-9-]{36}$/i.test(s);
function valid(t){return t&&validId(t.id)&&Number.isFinite(t.time)&&['Together','FaceTime'].includes(t.mode)&&['ideas','photos','open'].every(k=>Array.isArray(t[k])&&t[k].length===3)&&t.ideas.every(x=>typeof x==='string'&&x.length<=300)&&t.open.every(x=>typeof x==='boolean')&&t.photos.every(x=>typeof x==='string'&&(!x||/^data:image\/(webp|png|jpeg);base64,[a-z0-9+/=]+$/i.test(x)))&&typeof t.caption==='string'&&t.caption.length<=200}
export default async function handler(req,context){
 try{
 const url=new URL(req.url), action=url.searchParams.get('action'),method=req.method;
 if(method!=='GET'&&(req.headers.get('origin')!==url.origin||req.headers.get('content-type')!=='application/json'))return reply('Request rejected',403);
 const user=await getUser();
 if(!user)return reply('Sign in through Settings to open shared dates.',401);
 const store=getStore({name:'scratch-date-private',consistency:'strong'});
 if(action==='scrap'){
 const id=url.searchParams.get('id');
 if(method==='GET'&&!id){const {blobs}=await store.list({prefix:'scrap/'});return reply(await Promise.all(blobs.map(async b=>({id:b.key.slice(6),...(await store.getMetadata(b.key))?.metadata}))))}
 if(!validId(id))return reply('Invalid page',400);
 const key='scrap/'+id;
 if(method==='PUT'){
 const raw=await req.text();if(raw.length>4000000)return reply('Photos too large',413);
 const input=JSON.parse(raw),{title,day,cover,ticket}=input;
 if(input.kind==='memory'){
 const {caption,photo}=input;
 if(typeof title!=='string'||!title.trim()||title.length>80||typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day)||typeof caption!=='string'||caption.length>500||typeof photo!=='string'||photo.length>900000||(photo&&!/^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(photo)))return reply('Check your title, date and cover photo.',400);
 await store.setJSON(key,{kind:'memory',title:title.trim(),day,caption,photo},{onlyIfNew:true,metadata:{title:title.trim(),day,mode:'Memory',hasCover:!!photo}});return reply({id})
 }
 if(!valid(ticket)||ticket.id!==id||!ticket.open.every(Boolean)||typeof title!=='string'||!title.trim()||title.length>80||!/^\d{4}-\d{2}-\d{2}$/.test(day)||![0,1,2].includes(cover))return reply('Check the page title and date.',400);
 const chosen=ticket.photos[cover]?cover:ticket.photos.findIndex(Boolean);
 await store.setJSON(key,{ticket,title,day,cover:chosen},{onlyIfNew:true,metadata:{title,day,mode:ticket.mode,hasCover:chosen>=0}});
 return reply({id})
 }
 if(method==='DELETE'){
 const {blobs}=await store.list({prefix:'memory-entry/'+id+'/'});
 await Promise.all(blobs.map(blob=>store.delete(blob.key)));
 await store.delete(key);return reply(true)
 }
 const page=await store.get(key,{type:'json'});if(!page)return reply('Page not found.',404);
 if(method==='GET'&&url.searchParams.has('cover'))return reply(page.kind==='memory'?page.photo:page.ticket.photos[page.cover]||'');
 const prefix='memory-entry/'+id+'/';
 if(method==='GET'){const entry=url.searchParams.get('entry');if(entry){if(!validId(entry))return reply('Invalid entry',400);return reply(await store.get(prefix+entry,{type:'json'}))}const {blobs}=await store.list({prefix});return reply({...page,entries:blobs.map(b=>b.key.slice(prefix.length))})}
 if(method==='POST'){
 const raw=await req.text();if(raw.length>900000)return reply('Photo too large.',413);
 const {comment,photo,entryId}=JSON.parse(raw);
 if(!validId(entryId)||typeof comment!=='string'||comment.length>500||typeof photo!=='string'||(!comment.trim()&&!photo)||(photo&&!/^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(photo)))return reply('Add a comment or a photo.',400);
 await store.setJSON(prefix+entryId,{comment:comment.trim(),photo,time:Date.now(),author:user.user_metadata?.full_name||user.email?.split('@')[0]||'Member'},{onlyIfNew:true});return reply(true)
 }
 return reply('Unsupported request',405)
 }
 if(action==='jar'){
 const prefix='idea/';
 if(method==='GET'){const {blobs}=await store.list({prefix});return reply((await Promise.all(blobs.map(b=>store.get(b.key,{type:'json'})))).filter(Boolean))}
 const input=await req.json();
 if(method==='DELETE'&&validId(input.id)){await store.delete(prefix+input.id);return reply(true)}
 const cost=input.cost??(method==='POST'?0:null);if(!Number.isSafeInteger(cost)||cost<0||cost>1000000)return reply('Invalid cost',400);
 if(method==='PATCH'&&validId(input.id)){const key=prefix+input.id,old=await store.getWithMetadata(key,{type:'json'});if(!old)return reply('Idea removed',404);const item={...old.data,cost};const result=await store.setJSON(key,item,{onlyIfMatch:old.etag});return result.modified?reply(item):reply('Idea changed. Refresh the jar.',409)}
 if(method!=='POST'||!['Ryan 🐧','Lillyan 🦖'].includes(input.picker)||!['Together','FaceTime'].includes(input.mode)||!['First bite','Main event','Sweet ending'].includes(input.section)||typeof input.idea!=='string'||!input.idea.trim()||input.idea.length>180)return reply('Invalid idea',400);
 const item={id:crypto.randomUUID(),cost,picker:input.picker,mode:input.mode,section:input.section,idea:input.idea.trim()};await store.setJSON(prefix+item.id,item);return reply(item,201)
 }
 if(action==='list'&&method==='GET'){const [{blobs},pages]=await Promise.all([store.list({prefix:'ticket/'}),store.list({prefix:'scrap/'})]);const finished=new Set(pages.blobs.map(b=>b.key.slice(6)));return reply(await Promise.all(blobs.filter(b=>!finished.has(b.key.slice(7))).map(async b=>({id:b.key.slice(7),...(await store.getMetadata(b.key))?.metadata}))))}
 const id=url.searchParams.get('id');if(!validId(id))return reply('Invalid ticket',400);
 const key='ticket/'+id;
 if(method==='GET'){const item=await store.getWithMetadata(key,{type:'json'});return item?reply({ticket:item.data,revision:item.etag}):reply('Ticket removed.',404)}
 if(method==='DELETE'){await store.delete(key);return reply(true)}
 if(method==='PUT'){const raw=await req.text();if(raw.length>4000000)return reply('Photos too large.',413);const {ticket,revision}=JSON.parse(raw);
 if(!valid(ticket)||ticket.id!==id)return reply('Invalid ticket.',400);
 const result=await store.setJSON(key,ticket,{metadata:{time:ticket.time,mode:ticket.mode},...(revision?{onlyIfMatch:revision}:{onlyIfNew:true})});
 return result.modified?reply({revision:result.etag}):reply('Ticket changed elsewhere. Reopen the shared copy before editing.',409)}
 return reply('Unsupported request',405)
 }catch{return reply('Could not complete the request. Please retry.',503)}
}

