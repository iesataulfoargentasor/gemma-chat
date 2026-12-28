'use strict';
const $=id=>document.getElementById(id);
const paths={
 key:'M13 14a7 7 0 1 0-3-3L2 19v3h4l2-2v-2h2zm4-8h.1',
 eye:'M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 hidden:'M3 3l18 18M10 5q7-1 12 7l-3 4M6 6l-4 6q6 10 14 6M10 10q-2 4 4 4',
 arrow:'M3 12h18m-8-8 8 8-8 8',lock:'M6 10h12q2 0 2 2v8q0 2-2 2H6q-2 0-2-2v-8q0-2 2-2Zm1 0V7a5 5 0 0 1 10 0v3m-5 5v2',
 left:'M12 5l-7 7 7 7M19 5l-7 7 7 7',plus:'M12 3v18M3 12h18',
 menu:'M3 5h18M3 12h18M3 19h12',out:'M10 3H4v18h6M9 12h12m-5-5 5 5-5 5',
 down:'M5 9l7 7 7-7',moon:'M20.8 14.2A9.2 9.2 0 0 1 9.8 3.1a9.3 9.3 0 1 0 11 11.1Z',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5M19 19l1.5 1.5M4 20l1.5-1.5M19 5l1.5-1.5',
 book:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
 pen:'M3 21l5-1L21 7q1-1 0-2l-2-2q-1-1-2 0L4 16ZM14 6l4 4',
 code:'M7 6l-6 6 6 6M17 6l6 6-6 6M14 3l-4 18',send:'M3 3l18 9-18 9 3-9ZM6 12h14',stop:'M6 6h12v12H6z',
 chat:'M3 4h18v13H9l-6 4Z',trash:'M3 6h18M9 6V3h6v3m-10 0 1 15h12l1-15m-9 4v7m4-7v7',
 copy:'M8 8h13v13H8zM4 15H3V3h12v1',again:'M4 11a8 8 0 1 1 2 7M4 4v7h7'
};
function icon(id){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 for(const [key,val] of Object.entries({viewBox:'0 0 24 24',fill:id==='stop'?'currentColor':'none',stroke:'currentColor','stroke-width':1.8,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))svg.setAttribute(key,val);
 const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',paths[id]);svg.append(path);return svg
}
for(const i of document.querySelectorAll('[data-i]'))i.replaceWith(icon(i.dataset.i));
const make=(tag,cls='',text='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=text;return el};
const action=(name,label,run)=>{const b=make('button');b.title=label;b.setAttribute('aria-label',label);b.append(icon(name));b.onclick=run;return b};
const mobile=matchMedia('(max-width:760px)');
let key='',chats=[],active=null,job=null,epoch=0;
const model=$('models'),input=$('prompt');
const label=id=>Array.from(model.options).find(o=>o.value===id).text;
const errors={401:'El token no es válido. Comprueba que has copiado la clave de Gemma.',413:'La conversación es demasiado larga. Abre un nuevo chat.',429:'El Mac está ocupado. Espera un momento y vuelve a intentarlo.',502:'LM Studio no ha podido responder. Comprueba el modelo e inténtalo de nuevo.',504:'Se ha agotado el tiempo de respuesta.'};
async function request(path,token,control,body){
 const opts={method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,'ngrok-skip-browser-warning':'1',Accept:'application/json'},referrerPolicy:'no-referrer',cache:'no-store',credentials:'omit',redirect:'error',signal:control.signal};
 if(body){opts.headers['Content-Type']='application/json';opts.body=JSON.stringify(body)}
 const r=await fetch('https://futuristic-zandra-superarduous.ngrok-free.dev/v1/'+path,opts);
 if(!r.ok)throw Object.assign(new Error(errors[r.status]||'El servicio no está disponible. Inténtalo de nuevo.'),{status:r.status});
 return r.json()
}
function conceal(){ $('token').type='password';$('show').replaceChildren(icon('eye'));$('show').setAttribute('aria-label','Mostrar token') }
$('show').onclick=()=>{
 if($('token').type==='text')return conceal();
 $('token').type='text';$('show').replaceChildren(icon('hidden'));$('show').setAttribute('aria-label','Ocultar token')
};
$('enter').onsubmit=async e=>{
 e.preventDefault();const token=$('token').value.trim();conceal();
 if(!/^[a-f0-9]{64}$/.test(token)){$('feedback').textContent=errors[401];return}
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),24000),serial=epoch;
 $('feedback').textContent='';$('go').disabled=true;$('go').firstElementChild.textContent='Conectando…';
 try{
  const result=await request('models',token,ctrl);
  if(serial!==epoch)return;
  if(!Array.from(model.options).every(o=>result.data.some(item=>item.id===o.value)))throw new Error();
  key=token;$('token').value='';$('login').hidden=true;$('app').hidden=false;selectChat(null)
 }catch(err){$('feedback').textContent=err.status?err.message:'No se pudo conectar con Gemma. Comprueba la conexión y el estado del Mac.'}
 finally{clearTimeout(timer);$('go').disabled=false;$('go').firstElementChild.textContent='Entrar al chat'}
};
function drawer(on){
 $('app').classList.toggle('drawer',on&&mobile.matches);
 $('main').inert=on&&mobile.matches;
 if(!mobile.matches)$('app').classList.toggle('collapse',!on);
 if(on)$('close').focus()
}
function shut(){if(mobile.matches)drawer(false)}
$('open').onclick=()=>drawer(true);$('close').onclick=$('veil').onclick=()=>drawer(false);
mobile.addEventListener('change',()=>{$('app').className='';$('main').inert=false});
document.addEventListener('keydown',e=>{if(e.key==='Escape')shut()});
function theme(dark){document.body.classList.toggle('dark',dark);$('theme').replaceChildren(icon(dark?'sun':'moon'));$('theme').setAttribute('aria-label',dark?'Modo claro':'Modo oscuro')}
$('theme').onclick=()=>theme(!document.body.classList.contains('dark'));
function logout(msg=''){
 ++epoch;key='';job?.ctrl.abort();job=null;chats=[];active=null;input.value='';$('token').value='';conceal();
 $('app').hidden=true;$('login').hidden=false;$('feedback').textContent=msg;$('thread').replaceChildren();$('history').replaceChildren();
 $('app').className='';$('main').inert=false;model.selectedIndex=0;theme(false);controls()
}
$('logout').onclick=()=>logout();window.addEventListener('pagehide',()=>logout());
function resize(){input.style.height='auto';input.style.height=input.scrollHeight+'px'}
input.oninput=resize;
function historyList(){
 $('history').replaceChildren();
 for(const chat of chats){
  const row=make('div',chat===active?'row active':'row');
  const name=chat.items[0].content.slice(0,75);
  const open=action('chat',name,()=>selectChat(chat));open.append(make('span','',name));
  const del=action('trash','Eliminar conversación',()=>{
   if(!confirm('¿Eliminar esta conversación de la sesión?'))return;
   if(job?.chat===chat)job.ctrl.abort();
   chats=chats.filter(x=>x!==chat);if(chat===active)selectChat(null);else historyList()
  });del.className='icon';row.append(open,del);$('history').append(row)
 }
}
function selectChat(chat){
 if(active)active.draft=input.value;
 active=chat;input.value=chat?.draft||'';if(chat)model.value=chat.model;
 shut();historyList();render();resize();if(!mobile.matches)input.focus()
}
$('new').onclick=()=>selectChat(null);
model.onchange=()=>{if(active)active.model=model.value;shut()};
const prompts=['Explícame con un ejemplo sencillo ','Ayúdame a redactar ','Escribe y comenta un programa que '];
[...$('suggest').children].forEach((el,i)=>el.onclick=()=>{input.value=prompts[i];resize();input.focus()});
function inline(el,text){
 for(const part of text.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/g)){
  if(part.startsWith('**')&&part.endsWith('**')&&part.length>4)el.append(make('strong','',part.slice(2,-2)));
  else if(part.startsWith('`')&&part.endsWith('`')&&part.length>2)el.append(make('code','',part.slice(1,-1)));
  else el.append(part)
 }
}
function markdown(el,txt){
 const blocks=txt.split(/^```[^\n]*$/m);
 blocks.forEach((block,index)=>{
  if(index%2){const pre=make('pre');pre.append(make('code','',block.trimEnd().replace(/^\n/,'')));el.append(pre);return}
  let group;
  for(const line of block.split('\n')){
   if(!line.trim()){group=null;continue}
   const m=line.match(/^\s*(#{1,6}|[-*+] |\d+\. )\s*(.+)$/);
   if(m?.[1].startsWith('#')){
    const title=make(m[1].length<3?'h3':'h4');inline(title,m[2]);el.append(title);group=null
   }else if(m){
    const tag=/^\d/.test(m[1])?'ol':'ul';
    if(group?.localName!==tag){group=make(tag);el.append(group)}
    const item=make('li');inline(item,m[2]);group.append(item)
   }else{
    if(group?.localName!=='p'){group=make('p');el.append(group)}else group.append('\n');
    inline(group,line)
   }
  }
 })
}
function controls(){
 const stop=job&&job.chat===active;
 $('send').replaceChildren(icon(stop?'stop':'send'));
 $('send').title=stop?'Detener respuesta':'Enviar mensaje';$('send').setAttribute('aria-label',$('send').title);
 $('send').disabled=!!job&&!stop;model.disabled=!!job;
 input.placeholder=job&&!stop?'Hay otra respuesta en curso…':'Escribe un mensaje…'
}
function render(){
 $('main').classList.toggle('empty',!active);controls();
 const thread=$('thread');thread.replaceChildren();if(!active)return;
 for(const item of active.items){
  const el=make('article','msg '+item.role);thread.append(el);
  if(item.role==='user'){el.textContent=item.content;continue}
  const head=make('div','author');const logo=make('img');logo.src='./gemma.svg';logo.alt='';head.append(logo,label(item.model));el.append(head);
  if(item.pending){el.append(make('div','pending','Generando respuesta'));continue}
  if(item.error)el.append(make('p','',item.error));else markdown(el,item.content);
  const bar=make('div','actions');
  if(item.content){
   const copy=action('copy','Copiar respuesta',async()=>{
    try{await navigator.clipboard.writeText(item.content);copy.textContent='Copiado'}catch{copy.textContent='Selecciona el texto para copiar'}
    setTimeout(()=>copy.replaceChildren(icon('copy'),'Copiar'),1800)
   });copy.append('Copiar');bar.append(copy)
  }
  if(active.items.at(-1)===item&&!job){
   const retry=action('again','Volver a generar',()=>{if(job)return;active.items.pop();generate(active)});
   retry.append(item.error?'Reintentar':'Regenerar');bar.append(retry)
  }
  el.append(bar)
 }
 const feed=$('feed');feed.scrollTop=feed.scrollHeight;
 if(!job&&thread.lastChild?.offsetHeight>feed.clientHeight-32)feed.scrollTop-=thread.lastChild.offsetHeight-feed.clientHeight+48
}
async function generate(chat){
 const ctrl=new AbortController(),id=model.value;
 const task=job={ctrl,chat};chat.model=id;
 const messages=chat.items.filter((x,i,all)=>!x.error && !all[i+1]?.error).map(({role,content})=>({role,content}));
 const item={role:'assistant',content:'',model:id,pending:true};chat.items.push(item);render();
 const timer=setTimeout(()=>{task.expired=true;ctrl.abort()},312000);
 try{
  const body={model:id,messages,temperature:.4,max_tokens:4096,stream:false};
  if(messages.length>256||new Blob([JSON.stringify(body)]).size>524288){item.error=errors[413];return}
  const reply=await request('chat/completions',key,ctrl,body);
  if(job!==task)return;
  const text=reply?.choices?.[0]?.message?.content;
  if(reply.model!==id||typeof text!=='string'||!text.trim())item.error='El modelo no devolvió texto. Prueba a reformular la pregunta.';
  else item.content=text.trim()
 }catch(err){
  if(job!==task)return;
  if(err.status===401){logout(errors[401]);return}
  item.error=task.expired?errors[504]:ctrl.signal.aborted?'Respuesta detenida.':err.status?err.message:'No se pudo completar la petición. Comprueba tu conexión.'
 }finally{
  clearTimeout(timer);
  if(job===task){job=null;item.pending=false;render();historyList()}
 }
}
$('composer').onsubmit=e=>{
 e.preventDefault();
 if(job){if(job.chat===active)job.ctrl.abort();return}
 const text=input.value.trim();if(!text){input.focus();return}
 if(!active){active={items:[],draft:'',model:model.value};chats.unshift(active)}
 active.items.push({role:'user',content:text});active.draft='';input.value='';resize();historyList();generate(active);
 if(!mobile.matches)input.focus()
};
input.onkeydown=e=>{
 if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&!mobile.matches){
  e.preventDefault();if(!job)$('composer').requestSubmit()
 }
};
