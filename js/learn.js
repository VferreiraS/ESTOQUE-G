/* ===== Aprendizado local e melhorias =====
   Registra padrões de uso dentro da conta criptografada (payload.learn). Não treina modelo de IA e não envia nada para fora.
   O sistema não altera o próprio código: sugere ajustes de uso e monta uma fila de melhorias para enviar ao responsável pela atualização. */
const LEARN_LIMIT={pages:60,titles:250,questions:200,owners:60,approved:20,improvements:150,dismissed:60};
function learnNormalize(v){
 v=v&&typeof v==='object'&&!Array.isArray(v)?v:{};
 const pick=(x,max,fn)=>{const out={};if(x&&typeof x==='object'&&!Array.isArray(x)){for(const k of Object.keys(x).slice(0,max*2)){if(Object.keys(out).length>=max)break;if(typeof k!=='string'||!k||k.length>200)continue;const y=fn(x[k]);if(y!==undefined)out[k]=y}}return out};
 const count=n=>Number.isSafeInteger(n)&&n>=0&&n<1e9?n:0;
 const str=(s,n)=>typeof s==='string'?s.slice(0,n):'';
 const pr=v.prefs&&typeof v.prefs==='object'?v.prefs:{};
 return {
  on:v.on!==false,
  pages:pick(v.pages,LEARN_LIMIT.pages,n=>Number.isSafeInteger(n)&&n>0?n:undefined),
  titles:pick(v.titles,LEARN_LIMIT.titles,x=>x&&typeof x.t==='string'&&Number.isSafeInteger(x.n)&&x.n>0?{t:str(x.t,120),n:x.n}:undefined),
  questions:pick(v.questions,LEARN_LIMIT.questions,x=>x&&typeof x.t==='string'&&Number.isSafeInteger(x.n)&&x.n>0?{t:str(x.t,160),n:x.n,up:count(x.up),down:count(x.down)}:undefined),
  owners:pick(v.owners,LEARN_LIMIT.owners,x=>x&&typeof x==='object'&&!Array.isArray(x)?pick(x,10,n=>Number.isSafeInteger(n)&&n>0?n:undefined):undefined),
  approved:Array.isArray(v.approved)?v.approved.filter(x=>x&&typeof x.q==='string'&&typeof x.a==='string').slice(-LEARN_LIMIT.approved).map(x=>({q:str(x.q,300),a:str(x.a,800),at:str(x.at,40)})):[],
  improvements:Array.isArray(v.improvements)?v.improvements.filter(x=>x&&typeof x.text==='string').slice(0,LEARN_LIMIT.improvements).map(x=>({id:str(x.id,40)||('m'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)),key:str(x.key,120),text:str(x.text,400),kind:x.kind==='manual'?'manual':'auto',at:str(x.at,40),done:x.done===true})):[],
  dismissed:pick(v.dismissed,LEARN_LIMIT.dismissed,x=>x===true?true:undefined),
  prefs:{startPage:typeof pr.startPage==='string'&&pr.startPage.length<=40?pr.startPage:''}
 };
}
function learnCfg(){const p=authSession&&authSession.payload;if(!p)return learnNormalize({});if(!p.learn)p.learn=learnNormalize({});return p.learn}
let learnTimer=null,learnHintedFor=null;
function learnSchedule(){if(!authSession)return;clearTimeout(learnTimer);learnTimer=setTimeout(learnFlush,1200)}
async function learnFlush(){learnTimer=null;if(!authSession)return;try{await authPersist(JSON.stringify(state))}catch(e){}}
function learnKey(q){return normalText(String(q).trim().slice(0,160)).slice(0,160)}
function learnPage(p){if(!authSession)return;const c=learnCfg();if(!c.on||!labels[p])return;c.pages[p]=(c.pages[p]||0)+1;learnSchedule()}
function learnStartPage(){const s=learnCfg().prefs.startPage;return s&&s!=='admin'&&s!=='account'&&labels[s]?s:'home'}
function learnTitle(title){const c=learnCfg();if(!c.on)return;const t=String(title).trim().slice(0,120),key=normalText(t).slice(0,120);if(key.length<3)return;const row=c.titles[key];if(!row&&Object.keys(c.titles).length>=LEARN_LIMIT.titles)return;c.titles[key]={t:row?row.t:t,n:(row?row.n:0)+1}}
function learnQuestion(q){const c=learnCfg();if(!c.on)return;const t=String(q).trim().slice(0,160),key=learnKey(q);if(key.length<2)return;const row=c.questions[key];if(!row&&Object.keys(c.questions).length>=LEARN_LIMIT.questions)return;c.questions[key]={t:row?row.t:t,n:(row?row.n:0)+1,up:row?row.up:0,down:row?row.down:0}}
function learnOwner(corr,ownerId){const c=learnCfg();if(!c.on||!corr||!ownerId)return;if(!c.owners[corr]&&Object.keys(c.owners).length>=LEARN_LIMIT.owners)return;const row=c.owners[corr]||{};row[ownerId]=(row[ownerId]||0)+1;c.owners[corr]=row}
function learnImprovement(text,key,kind){const c=learnCfg();if(!text)return;if(key&&c.improvements.some(x=>x.key===key))return;if(c.improvements.length>=LEARN_LIMIT.improvements)c.improvements.splice(c.improvements.length-1,1);c.improvements.unshift({id:'m'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),key:key||'',text:String(text).slice(0,400),kind:kind==='manual'?'manual':'auto',at:new Date().toISOString(),done:false})}
function learnBoot(){const s=authSession;if(!s||learnHintedFor===s)return;learnHintedFor=s;setTimeout(()=>{if(authSession!==s||modal.open)return;const n=learnSuggestions().length;if(n)notify(n+' sugestão(ões) de melhoria. Veja em Assistente → Aprendizado e melhorias.')},1500)}
function learnSuggestions(){
 if(!authSession)return [];
 const c=learnCfg(),out=[],today=iso(),done=c.dismissed;
 const add=(key,title,detail,action)=>{if(!done[key]&&out.length<6)out.push({key,title,detail,action})};
 const pages=Object.keys(c.pages).filter(p=>p!=='home'&&p!=='account'&&p!=='admin'&&labels[p]).sort((a,b)=>c.pages[b]-c.pages[a]);
 if(pages.length&&c.pages[pages[0]]>=15&&c.prefs.startPage!==pages[0])add('start:'+pages[0],'Começar o sistema por '+labels[pages[0]]+'?','Você abriu “'+labels[pages[0]]+'” '+c.pages[pages[0]]+' vezes. Posso fazer o sistema abrir direto nessa tela.',{type:'start',page:pages[0]});
 for(const corr of Object.keys(c.owners)){const row=c.owners[corr],top=Object.keys(row).sort((a,b)=>row[b]-row[a])[0],cur=state.corridors.find(x=>x.id===corr);if(!cur||!top)continue;const total=Object.values(row).reduce((s,n)=>s+n,0);if(row[top]>=3&&top!==cur.owner&&row[top]/total>=0.6&&(top==='todos'||state.team.some(x=>x.id===top)))add('owner:'+corr+':'+top,'Responsável do corredor '+cur.number+'?','Nas tarefas que você cadastrou para este corredor, '+row[top]+' de '+total+' foram de '+owner(top)+'. Hoje o cadastro diz '+owner(cur.owner)+'.',{type:'owner',corridor:corr,owner:top})}
 const noOwner=state.tasks.filter(t=>t.status!=='Concluído'&&!t.owner).length;
 if(noOwner>=3)add('noowner:'+noOwner,noOwner+' tarefas abertas sem responsável','Defina um responsável para nenhuma tarefa ficar esquecida.',{type:'page',page:'tasks'});
 const old=state.tasks.filter(t=>t.status!=='Concluído'&&days(today,t.date)>=7).length;
 if(old>=3)add('old:'+old,old+' tarefas abertas há 7 dias ou mais','Revise se ainda fazem sentido, conclua ou ajuste o prazo.',{type:'page',page:'tasks'});
 const rep=Object.keys(c.titles).map(k=>c.titles[k]).filter(r=>r.n>=4).sort((a,b)=>b.n-a.n)[0];
 if(rep)add('repeat:'+normalText(rep.t).slice(0,80),'Tarefa que se repete: “'+rep.t+'”','Você cadastrou esta tarefa '+rep.n+' vezes. Se é uma rotina, anote na fila de melhorias um recurso de repetição para o sistema.',{type:'page',page:'assistant'});
 const open=c.improvements.filter(x=>!x.done).length;
 if(open>=5)add('queue:'+open,open+' melhorias na fila','Copie o relatório de melhorias e envie para a próxima atualização do sistema.',{type:'page',page:'assistant'});
 return out;
}
async function learnApply(key){
 const s=learnSuggestions().find(x=>x.key===key);if(!s||!authSession)return;const c=learnCfg(),a=s.action;
 if(a.type==='page'){go(a.page);return}
 if(a.type==='start'){c.prefs.startPage=a.page;c.dismissed[key]=true;learnSchedule();render();notify('Pronto. O sistema vai abrir direto em '+labels[a.page]+'.');return}
 if(a.type==='owner'){const cur=state.corridors.find(x=>x.id===a.corridor);if(!cur)return;if(!confirm('Alterar o responsável do corredor '+cur.number+' para '+owner(a.owner)+'? As tarefas já cadastradas não mudam.'))return;cur.owner=a.owner;c.dismissed[key]=true;await save();render();notify('Responsável do corredor atualizado.')}
}
function learnDismiss(key){if(!authSession)return;const c=learnCfg();c.dismissed[key]=true;learnSchedule();render()}
function learnToggle(on){if(!authSession)return;learnCfg().on=!!on;learnSchedule();render();notify(on?'Aprendizado ativado.':'Aprendizado pausado. Nada novo será registrado.')}
function learnReset(){if(!authSession||!confirm('Apagar tudo o que foi aprendido? As tarefas, NFs e equipe não serão apagadas.'))return;const on=learnCfg().on;authSession.payload.learn=learnNormalize({on});learnSchedule();render();notify('Aprendizado apagado.')}
function learnAddManual(){if(!authSession)return;const el=$('learn-note'),text=el?el.value.trim():'';if(!text){notify('Escreva a melhoria antes de anotar.');return}learnImprovement(text,'','manual');learnSchedule();render();notify('Melhoria anotada.')}
function learnToggleDone(id){if(!authSession)return;const item=learnCfg().improvements.find(x=>x.id===id);if(!item)return;item.done=!item.done;learnSchedule();render()}
function learnRemove(id){if(!authSession)return;const c=learnCfg();c.improvements=c.improvements.filter(x=>x.id!==id);learnSchedule();render()}
function learnRate(index,value){
 if(!authSession)return;const m=assistantMessages[index],prev=assistantMessages[index-1];
 if(!m||m.role!=='bot'||!m.result||m.result.pending||!prev||prev.role!=='user')return;
 const c=learnCfg();if(!c.on){notify('O aprendizado está pausado. Ative em Aprendizado e melhorias para registrar sua avaliação.');return}
 const q=prev.text,key=learnKey(q),row=c.questions[key],old=m.result.rated||0,next=value===old?0:value;
 if(row){if(old===1)row.up=Math.max(0,row.up-1);if(old===-1)row.down=Math.max(0,row.down-1);if(next===1)row.up++;if(next===-1)row.down++}
 m.result.rated=next;
 const q300=q.slice(0,300);c.approved=c.approved.filter(x=>x.q!==q300);
 if(next===1&&m.result.ai&&!m.result.error)c.approved=c.approved.concat([{q:q300,a:String(m.result.text).slice(0,800),at:new Date().toISOString()}]).slice(-LEARN_LIMIT.approved);
 if(next===-1)learnImprovement('Resposta reprovada: “'+q.slice(0,160)+'”','rated:'+key,'auto');
 learnSchedule();render();
}
function learnRateHTML(message,index){const r=message&&message.result;if(!r||r.pending)return '';const v=r.rated||0;return '<div class="learn-rate" role="group" aria-label="Avaliar esta resposta"><span class="small">Esta resposta ajudou?</span><button type="button" onclick="learnRate('+index+',1)" aria-pressed="'+(v===1)+'" aria-label="Ajudou">👍</button><button type="button" onclick="learnRate('+index+',-1)" aria-pressed="'+(v===-1)+'" aria-label="Não ajudou">👎</button></div>'}
function learnDecorate(kind){
 if(kind!=='task'||!authSession)return;const f=$('editor'),ti=f.elements.title;if(!ti)return;
 ti.setAttribute('list','learn-titles');let dl=document.getElementById('learn-titles');if(!dl){dl=document.createElement('datalist');dl.id='learn-titles';document.body.appendChild(dl)}
 const c=learnCfg();dl.innerHTML=Object.keys(c.titles).map(k=>c.titles[k]).sort((a,b)=>b.n-a.n).slice(0,80).map(r=>'<option value="'+esc(r.t)+'"></option>').join('');
 let hint=document.getElementById('learn-hint');if(!hint){hint=document.createElement('p');hint.id='learn-hint';hint.className='small';hint.setAttribute('role','status')}
 $('fields').appendChild(hint);learnHintFor(f.elements.corridor?f.elements.corridor.value:'');
}
function learnHintFor(corr){const hint=document.getElementById('learn-hint');if(!hint)return;const row=corr&&learnCfg().owners[corr];if(!row){hint.textContent='';return}const top=Object.keys(row).sort((a,b)=>row[b]-row[a])[0];hint.textContent='Pelo seu histórico, este corredor costuma ser de '+owner(top)+'. Ajuste o responsável se precisar.'}
function learnReport(){
 const c=learnCfg(),open=c.improvements.filter(x=>!x.done),done=c.improvements.filter(x=>x.done),store=authSession?authSession.payload.store:'';
 const topQ=Object.keys(c.questions).map(k=>c.questions[k]).sort((a,b)=>b.n-a.n).slice(0,15);
 const lines=['Relatório de melhorias · Estoque 99','Estoque: '+store+' · Gerado em '+new Date().toLocaleString('pt-BR'),'','Conteúdo: sugestões, perguntas e avaliações. Não inclui cadastros de tarefas, NFs nem equipe.','','PENDENTES ('+open.length+')'];
 for(const x of open)lines.push('- ['+(x.kind==='manual'?'anotada':'detectada pelo uso')+'] '+x.text);
 lines.push('','CONCLUÍDAS ('+done.length+')');for(const x of done.slice(0,30))lines.push('- '+x.text);
 lines.push('','PERGUNTAS MAIS USADAS NO ASSISTENTE');for(const q of topQ)lines.push('- '+q.t+' ('+q.n+'x'+(q.down?', avaliadas como não ajudou: '+q.down:'')+')');
 return lines.join('\n');
}
function learnDownloadReport(){const url=URL.createObjectURL(new Blob([learnReport()],{type:'text/plain;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='melhorias-estoque-'+iso()+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);notify('Relatório solicitado. Confira a pasta de downloads.')}
async function learnCopyReport(){try{await navigator.clipboard.writeText(learnReport());notify('Relatório copiado. Cole em uma mensagem ou e-mail.')}catch(e){learnDownloadReport()}}
function learnPanel(){
 if(!authSession)return '';const c=learnCfg(),sug=learnSuggestions(),open=c.improvements.filter(x=>!x.done),doneN=c.improvements.length-open.length,topQ=Object.keys(c.questions).map(k=>c.questions[k]).sort((a,b)=>b.n-a.n).slice(0,6);
 const nPages=Object.values(c.pages).reduce((s,n)=>s+n,0),nTitles=Object.keys(c.titles).length,nOwners=Object.keys(c.owners).length;
 return '<div class="panel help learn-panel"><div class="panelhead"><h2>🧠 Aprendizado e melhorias <span class="pill">'+(c.on?'Ativo':'Pausado')+'</span></h2></div><div class="learn-body">'
 +'<p class="small">Aprende com o seu uso e fica dentro da conta criptografada, junto com as tarefas. Registra telas que você mais abre, responsáveis por corredor, títulos de tarefas, perguntas e avaliações das respostas. Não treina nenhum modelo de IA e não envia nada para fora.</p>'
 +'<div class="toolbar"><label class="ai-check"><input type="checkbox" '+(c.on?'checked':'')+' onchange="learnToggle(this.checked)"> Aprender com o uso</label><button type="button" onclick="learnReset()">Apagar o que foi aprendido</button></div>'
 +'<p class="small">Registrado até agora: '+nPages+' acessos a telas, '+nTitles+' títulos de tarefas, '+nOwners+' corredores com histórico de responsável, '+c.approved.length+' respostas da IA aprovadas.</p>'
 +'<h3>Sugestões para você</h3>'+(sug.length?sug.map(s=>'<div class="learn-item"><div><b>'+esc(s.title)+'</b><p class="small">'+esc(s.detail)+'</p></div><div class="toolbar">'+(s.action.type==='page'?'<button data-key="'+esc(s.key)+'" onclick="learnApply(this.dataset.key)">Abrir</button>':'<button class="primary" data-key="'+esc(s.key)+'" onclick="learnApply(this.dataset.key)">Aplicar</button>')+'<button data-key="'+esc(s.key)+'" onclick="learnDismiss(this.dataset.key)">Agora não</button></div></div>').join(''):'<p class="small">Nenhuma sugestão agora. Elas aparecem quando houver padrão suficiente no seu uso.</p>')
 +'<h3>Perguntas mais usadas</h3>'+(topQ.length?'<div class="assistant-chips">'+topQ.map(q=>'<button data-q="'+esc(q.t)+'" onclick="askAssistant(this.dataset.q)">'+esc(q.t)+'</button>').join('')+'</div>':'<p class="small">Ainda sem perguntas registradas.</p>')
 +'<h3>Fila de melhorias</h3><p class="small">Ideias anotadas por você e situações detectadas no uso, como perguntas sem resposta útil e respostas reprovadas. Envie o relatório para a próxima atualização do sistema.</p>'
 +'<div class="learn-note"><label>Anotar uma melhoria<textarea id="learn-note" maxlength="400" placeholder="Ex.: quero um campo de quantidade na NF"></textarea></label><div><button type="button" onclick="learnAddManual()">Anotar</button></div></div>'
 +(open.length?open.map(x=>'<div class="learn-item"><div><b>'+esc(x.text)+'</b><p class="small">'+(x.kind==='manual'?'Anotada por você':'Detectada pelo uso')+(x.at?' · '+esc(date(x.at.slice(0,10))):'')+'</p></div><div class="toolbar"><button data-id="'+esc(x.id)+'" onclick="learnToggleDone(this.dataset.id)">Concluir</button><button class="danger" data-id="'+esc(x.id)+'" onclick="learnRemove(this.dataset.id)">Excluir</button></div></div>').join(''):'<p class="small">Nenhuma melhoria pendente.</p>')
 +(doneN?'<p class="small">'+doneN+' melhoria(s) concluída(s).</p>':'')
 +'<div class="toolbar"><button class="primary" onclick="learnCopyReport()">Copiar relatório</button><button onclick="learnDownloadReport()">Baixar relatório (.txt)</button></div>'
 +'<p class="small">O relatório traz perguntas, sugestões e avaliações. Não traz cadastros de tarefas, NFs nem equipe.</p></div></div>';
}
{const __go=go;go=function(p){learnPage(p);return __go.apply(this,arguments)}}
{const __oe=openEditor;openEditor=function(kind,id){const r=__oe.apply(this,arguments);learnDecorate(kind);return r}}
{const __ask=askAssistant;askAssistant=function(question){const q=String(question==null?'':question).trim().slice(0,1000);if(q&&authSession)learnQuestion(q);const before=assistantMessages.length;const r=__ask.apply(this,arguments);const last=assistantMessages[assistantMessages.length-1];if(q&&authSession&&assistantMessages.length>before&&last&&last.role==='bot'&&last.result&&/^Não encontrei registros para|^Não identifiquei/.test(last.result.text)){learnImprovement('Pergunta sem resposta útil: “'+q.slice(0,200)+'”','unanswered:'+normalText(q).slice(0,100),'auto');if(page==='assistant')render()}learnSchedule();return r}}
{const __aiAsk=aiAsk;aiAsk=async function(question){const q=String(question==null?'':question).trim().slice(0,1000);if(q&&authSession)learnQuestion(q);return __aiAsk.apply(this,arguments)}}
{const __aiMsgs=aiMessages;aiMessages=function(question,level){const m=__aiMsgs.apply(this,arguments);const c=authSession?learnCfg():null;if(level==='data'&&c&&c.on&&c.approved.length){const ex=c.approved.slice(-5).map((x,i)=>'Exemplo '+(i+1)+'\nPergunta: '+x.q+'\nResposta aprovada: '+x.a).join('\n\n');m[0].content+='\n\nEXEMPLOS APROVADOS PELO USUÁRIO (use só como referência de estilo e formato; os dados atuais são os do bloco DADOS):\n'+ex}return m}}
$('editor').addEventListener('change',ev=>{if(ev.target&&ev.target.name==='corridor')learnHintFor(ev.target.value)});
$('editor').addEventListener('submit',ev=>{
 if(!authSession||!editing||editing.kind!=='task'||editing.id)return;const f=ev.target,title=f.elements.title?f.elements.title.value.trim():'',corr=f.elements.corridor?f.elements.corridor.value:'',own=f.elements.owner?f.elements.owner.value:'';
 if(!title)return;
 setTimeout(()=>{if(!authSession||modal.open)return;learnTitle(title);if(corr&&own)learnOwner(corr,own);learnSchedule()},250);
});

state.alertSettings=normalizeAlertSettings(state.alertSettings);state.alertSnoozes=normalizeSnoozes(state.alertSnoozes);icons.alerts='⏱';labels.alerts='Alertas';icons.assistant='✦';labels.assistant='Assistente';icons.plans='▣';labels.plans='Plano de ação';
let renderedDay=iso();setInterval(()=>{if(!modal.open&&iso()!==renderedDay){renderedDay=iso();render()}},15000);setInterval(()=>checkAlerts(),60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!modal.open){if(iso()!==renderedDay){renderedDay=iso();render()}checkAlerts()}});render();$('boot-status').style.display='none';
