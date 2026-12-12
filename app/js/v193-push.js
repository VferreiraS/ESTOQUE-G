(function(){
'use strict';
/* v193: avisos com o app fechado (Web Push).
   - Ligar: Minha conta → "Avisos no iPhone" (só num toque; no iPhone só no app da Tela de Início, iOS 16.4+).
   - Inscrição em push/{uid} (Firestore): {subs:[{e,p,a,at}] (até 5 aparelhos), loja (32 hex), at}. Regras: só o dono grava; membros da loja leem.
   - Envio: o aparelho que fez a ação chama o Worker (PUSH_URL) com o ID token do Firebase; o Worker lê push/{uid} com esse token.
   - Aviso sem conteúdo: só o tipo e, no máximo, o número da NF. Sem PUSH_URL configurado, tudo fica quieto (nada quebra). */
var W=window;
var PUSH_URL='';/* endereço do Worker (ex.: https://stok-push.SEU-USUARIO.workers.dev) — vazio = desligado */
var VAPID_PUBLIC='BGhegdaGS7DjLMA0Y7zAGHotT6dvVs6wQNfuvUBbzAzeYkHF_nLdWtGBRqutNBOS9uhXbxDLDgwarQOI37UEr94';
var LK='lojasg.estoque99.push-on';
function url(){var u=W.E99_PUSH_URL!=null?W.E99_PUSH_URL:PUSH_URL;return typeof u==='string'&&/^https?:\/\//.test(u)?u.replace(/\/+$/,''):''}
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){return null}}
function dec(s){return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'==='.slice((s.length+3)%4)),function(c){return c.charCodeAt(0)})}
function isIOS(){return /iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)}
function installed(){try{return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}catch(e){return false}}
function norm(s){return String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').trim().toLowerCase()}
function say(m){try{notify(m)}catch(e){}}

function pode(){
  if(!('serviceWorker' in navigator)||!('PushManager' in W)||!('Notification' in W))return {ok:false,why:isIOS()?'No iPhone, adicione o StoK à Tela de Início (Compartilhar → Adicionar à Tela de Início) e abra por lá. Precisa do iOS 16.4 ou mais novo.':'Este navegador não tem avisos.'};
  if(isIOS()&&!installed())return {ok:false,why:'No iPhone, os avisos só funcionam no app da Tela de Início. No Safari: Compartilhar → Adicionar à Tela de Início, e abra o StoK por lá.'};
  return {ok:true};
}
async function nuvem(){if(!W.e99Cloud||!e99Cloud.load)return null;try{var c=await e99Cloud.load(),u=c&&c.auth&&c.auth.currentUser;if(!u||u.isAnonymous)return null;var loja=e99Cloud.sid?await e99Cloud.sid():'';return {c:c,u:u,loja:/^[0-9a-f]{32}$/.test(loja||'')?loja:''}}catch(e){return null}}
function subRec(s){var j=s.toJSON?s.toJSON():s;return {e:String(j.endpoint||''),p:String(j.keys&&j.keys.p256dh||''),a:String(j.keys&&j.keys.auth||''),at:Date.now()}}
async function guardar(sub){var n=await nuvem();if(!n)throw Error('Ligue a nuvem (e-mail) da conta para receber avisos.');if(!n.loja)throw Error('Entre na equipe (código da equipe) para receber avisos.');
  var ref=n.c.db.collection('push').doc(n.u.uid),old=[];try{var d=(await ref.get()).data();old=d&&Array.isArray(d.subs)?d.subs:[]}catch(e){}
  var r=subRec(sub),list=old.filter(function(x){return x&&x.e&&x.e!==r.e}).concat([r]).slice(-5);
  await ref.set({subs:list,loja:n.loja,at:Date.now()});return true}
async function tirar(endpoint){var n=await nuvem();if(!n)return;var ref=n.c.db.collection('push').doc(n.u.uid);try{var d=(await ref.get()).data();if(!d)return;var list=(d.subs||[]).filter(function(x){return x&&x.e!==endpoint});await ref.set({subs:list,loja:d.loja||n.loja,at:Date.now()})}catch(e){}}

/* Ligar: chamar só dentro de um toque. */
async function ligar(){var p=pode();if(!p.ok)return p;
  var perm=Notification.permission==='granted'?'granted':await Notification.requestPermission();
  if(perm!=='granted')return {ok:false,why:perm==='denied'?'Os avisos estão bloqueados. No iPhone: Ajustes → Notificações → StoK. No PC: cadeado da barra de endereço → Notificações.':'Permissão não dada.'};
  var reg=await navigator.serviceWorker.ready;
  var sub=await reg.pushManager.getSubscription();
  if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:dec(VAPID_PUBLIC)});
  await guardar(sub);ls(LK,'1');return {ok:true}}
async function desligar(){ls(LK,null);try{var reg=await navigator.serviceWorker.ready,sub=await reg.pushManager.getSubscription();if(sub){await tirar(sub.endpoint);await sub.unsubscribe()}}catch(e){}return {ok:true}}
async function ligado(){try{if(!('serviceWorker' in navigator)||!('PushManager' in W))return false;var reg=await navigator.serviceWorker.ready,pm=reg.pushManager;var st=pm.permissionState?await pm.permissionState({userVisibleOnly:true}):Notification.permission;if(st!=='granted')return false;return !!(await pm.getSubscription())}catch(e){return false}}

/* Enviar ao Worker. Falha calada (sem endereço, sem rede, sem nuvem). */
async function enviar(tipo,para,nf){try{var u=url();if(!u)return {ok:false,why:'sem-url'};var n=await nuvem();if(!n||!n.loja)return {ok:false,why:'sem-nuvem'};
  para=(para||[]).filter(function(x){return x&&x!==n.u.uid});if(tipo!=='teste'&&!para.length)return {ok:false,why:'ninguem'};
  var tok=await n.u.getIdToken();var body={tipo:tipo,loja:n.loja,para:para.slice(0,50)};if(nf&&/^\d{1,15}$/.test(String(nf)))body.nf=String(nf);
  var r=await fetch(u+'/send',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify(body)});
  var j=null;try{j=await r.json()}catch(e){}return {ok:r.ok,res:j}}catch(e){return {ok:false,why:'erro'}}}
function membros(){try{return (W.e99CloudMembers?e99CloudMembers():[]).filter(function(m){return m&&m.uid})}catch(e){return []}}
function todos(){return membros().map(function(m){return m.uid})}
function quemE(owner){var o=norm(owner);if(!o)return [];if(o==='todos')return todos();var p=(typeof state!=='undefined'&&state.team||[]).find(function(x){return norm(x.name)===o}),lg=p&&p.login?norm(p.login):'';
  return membros().filter(function(m){return norm(m.nome)===o||(lg&&norm(m.login)===lg)}).map(function(m){return m.uid})}
function nfNum(n){var d=String(n&&n.number||'').replace(/\D/g,'');return d.length&&d.length<=15?d:''}

/* Eventos: diferença entre o que estava na tela e o que foi salvo por uma ação da pessoa. */
var base=null,lastAct=0;
['pointerdown','keydown','touchstart'].forEach(function(ev){document.addEventListener(ev,function(){lastAct=Date.now()},true)});
function foto(){if(typeof state==='undefined'||!state)return null;var nfs={},acts={};(state.nfs||[]).forEach(function(n){if(n&&n.id)nfs[n.id]=n.status||''});(state.plans||[]).forEach(function(p){(p&&p.activities||[]).forEach(function(a){if(a&&a.id)acts[p.id+'|'+a.id]=norm(a.owner)})});return {nfs:nfs,acts:acts}}
function eventos(a,b){var out=[];if(!a||!b)return out;
  (state.nfs||[]).forEach(function(n){if(!n||!n.id)return;var was=a.nfs[n.id];if(was===undefined)out.push({tipo:n.status==='Em divergência'?'div':'nf',nf:nfNum(n),para:'todos'});else if(n.status==='Em divergência'&&was!=='Em divergência')out.push({tipo:'div',nf:nfNum(n),para:'todos'})});
  (state.plans||[]).forEach(function(p){(p&&p.activities||[]).forEach(function(x){if(!x||!x.id||x.done)return;var k=p.id+'|'+x.id,o=norm(x.owner);if(o&&a.acts[k]!==o)out.push({tipo:'plano',owner:x.owner})})});
  return out}
function disparar(ev){if(!url()||!ev.length)return;var seen={};ev.forEach(function(e){if(e.tipo==='plano'){var ps=quemE(e.owner);ps.forEach(function(u){if(!seen['p'+u]){seen['p'+u]=1}});return}var k=e.tipo+e.nf;if(seen[k])return;seen[k]=1;enviar(e.tipo,todos(),e.nf)});
  var pl=Object.keys(seen).filter(function(k){return k[0]==='p'}).map(function(k){return k.slice(1)});if(pl.length)enviar('plano',pl)}
if(typeof save==='function'){var saveB=save;save=async function(){var before=base||foto(),r=await saveB.apply(this,arguments);try{var now=foto();if(authSession&&Date.now()-lastAct<60000)disparar(eventos(before,now));base=now}catch(e){}return r}}
if(typeof render==='function'){var rB=render;render=function(){var r=rB.apply(this,arguments);try{base=foto()}catch(e){}try{painel()}catch(e){}return r}}

/* Chat: equipe (chatSend) e privadas/grupos (v138 chama e99Push.chat com os destinatários). */
var chatT=0;function chatAviso(para){var now=Date.now();if(now-chatT<1500)return;chatT=now;enviar('chat',para)}
if(typeof W.chatSend==='function'){var csB=W.chatSend;W.chatSend=async function(){var ok=await csB.apply(this,arguments);try{if(ok)chatAviso(todos())}catch(e){}return ok}}

/* Minha conta → "Avisos no iPhone" */
function painelHTML(on){var p=pode();return '<div class="panel help" id="push-panel"><h2>Avisos no iPhone</h2>'
  +'<p>Receba aviso de NF nova, NF em divergência, mensagem no chat e atividade do plano para você, <b>mesmo com o StoK fechado</b>.</p>'
  +'<p class="small">No iPhone só funciona no app da Tela de Início (iOS 16.4 ou mais novo). No PC, no Chrome ou Edge. O aviso não mostra o conteúdo: só o tipo e o número da NF.</p>'
  +(p.ok?'':'<p class="notice" id="push-why">'+esc(p.why)+'</p>')
  +'<div class="toolbar"><button type="button" class="primary" id="push-on" onclick="e99Push.tapLigar()"'+(p.ok?'':' disabled')+'>'+(on?'Avisos ligados ✓':'Ligar avisos')+'</button>'
  +'<button type="button" id="push-test" onclick="e99Push.tapTeste()"'+(p.ok?'':' disabled')+'>Testar aviso</button>'
  +(on?'<button type="button" id="push-off" onclick="e99Push.tapDesligar()">Desligar</button>':'')+'</div>'
  +(url()?'':'<p class="small" id="push-nourl">O servidor de avisos ainda não foi configurado: por enquanto o teste só mostra um aviso neste aparelho.</p>')+'</div>'}
var drawN=0;async function painel(force){if(typeof page==='undefined'||page!=='account'||!authSession)return;var v=document.getElementById('view');if(!v||(!force&&document.getElementById('push-panel')))return;var my=++drawN;var on=await ligado();if(my!==drawN||page!=='account')return;var old=document.getElementById('push-panel');if(old){if(!force)return;old.outerHTML=painelHTML(on);return}var g=v.querySelector('.grid2')||v;g.insertAdjacentHTML('beforeend',painelHTML(on))}
function redesenhar(){return painel(true)}

W.e99Push={pode:pode,ligar:ligar,desligar:desligar,ligado:ligado,enviar:enviar,url:url,
  chat:function(para){try{chatAviso(Array.isArray(para)?para:[])}catch(e){}},
  _eventos:function(a){return eventos(a,foto())},_foto:foto,
  tapLigar:async function(){try{var r=await ligar();say(r.ok?'Avisos ligados neste aparelho.':r.why)}catch(e){say('Não deu para ligar os avisos: '+(e.message||e))}await redesenhar()},
  tapDesligar:async function(){await desligar();say('Avisos desligados neste aparelho.');redesenhar()},
  tapTeste:async function(){try{if(!(await ligado())){var r=await ligar();if(!r.ok){say(r.why);return}}if(url()){var s=await enviar('teste',[]);if(s.ok&&s.res&&s.res.enviados){say('Teste enviado. O aviso chega em alguns segundos (pode fechar o app).');return}say('O servidor de avisos não respondeu. Mostrando um aviso local.')}
    var reg=await navigator.serviceWorker.ready;await reg.showNotification('StoK',{body:'Teste de aviso do StoK',tag:'stok-teste',icon:'icons/icon-192-v192.png',badge:'icons/icon-192-v192.png',data:{page:'home'}});if(!url())say('Aviso local mostrado. Com o servidor configurado, chega mesmo com o app fechado.')}catch(e){say('Não deu para testar: '+(e.message||e))}redesenhar()}};
/* Renova a inscrição guardada quando o app abre (o navegador pode trocar o endereço). */
setTimeout(async function(){try{if(ls(LK)!=='1'||!(await ligado()))return;var reg=await navigator.serviceWorker.ready,sub=await reg.pushManager.getSubscription();if(sub)await guardar(sub)}catch(e){}},20000);
})();
