(function(){
'use strict';
/* v182 · Bloqueio do app no computador (pedido do dono: ninguém usar o app pelo acesso remoto no PC da empresa).
   Um navegador não detecta AnyDesk/TeamViewer/RDP; a proteção é uma tela bloqueada que só abre com a senha da conta
   ou o Windows Hello (que normalmente não funciona por sessão remota). Só no PC (pointer: fine e largura >= 900 px).
   Bloqueia: sem uso por X min (gestor escolhe 1/5/10/15), aba oculta/minimizada > 30 s, abrir com sessão lembrada, Ctrl+L / "Bloquear agora".
   Enquanto bloqueado: o app fica inert + aria-hidden + invisível, a tela (#view) é esvaziada e redesenhada ao desbloquear,
   atalhos de teclado do app não passam, título da aba e notificações do sistema sem conteúdo. Vale para todas as abas (BroadcastChannel + storage). */
var K_ON='e99-lock-on',K_MIN='e99-lock-min',K_FAIL='e99-lock-fail',K_EVT='e99-lock-evt',WAITS=[30,60,300];
var locked=false,lastAct=Date.now(),hiddenAt=0,manualAt=0,busy=false,saved=[],obs=null,titleObs=null,msg='',bc=null;
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){return null}}
function isPC(){try{return matchMedia('(pointer: fine)').matches&&window.innerWidth>=900}catch(e){return false}}
function enabled(){if(ls('e99-test-nolock')&&!ls('e99-test-lock'))return false;return ls(K_ON)!=='off'}
function minutes(){var m=Number(ls(K_MIN));return [1,5,10,15].indexOf(m)>=0?m:5}
function active(){return typeof authSession!=='undefined'&&!!authSession&&enabled()&&isPC()}
function isGestor(){return !!(authSession&&authSession.payload&&authSession.payload.role==='gestor')}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function fails(){try{var f=JSON.parse(ls(K_FAIL)||'{}');return {n:Number(f.n)||0,until:Number(f.until)||0}}catch(e){return {n:0,until:0}}}
function waitLeft(){return Math.max(0,Math.ceil((fails().until-Date.now())/1000))}
function fmt(s){return s>=60?Math.ceil(s/60)+' min':s+' s'}
function logo(){var i=document.querySelector('.brand .logo img');return i?i.getAttribute('src'):''}
function hasBio(){try{return !!(authSession&&authSession.record&&authSession.record.bio&&window.PublicKeyCredential)}catch(e){return false}}

function setTitle(){if(locked&&document.title!=='StoK · bloqueado')document.title='StoK · bloqueado'}
function hideBody(){var kids=document.body.children;for(var i=0;i<kids.length;i++){var el=kids[i];if(el.id==='e99-lock'||el.tagName==='SCRIPT'||el.tagName==='STYLE'||el.hasAttribute('data-e99-lk'))continue;saved.push({el:el,inert:el.hasAttribute('inert'),aria:el.getAttribute('aria-hidden')});el.setAttribute('inert','');el.setAttribute('aria-hidden','true');el.setAttribute('data-e99-lk','1')}}
function render(){var box=document.getElementById('e99-lock');if(!box)return;var w=waitLeft(),name=authSession?(authSession.record.login||''):'',store=authSession&&authSession.payload?authSession.payload.store||'':'';
 box.innerHTML='<div class="lk-card" role="dialog" aria-modal="true" aria-labelledby="lk-t"><img class="lk-logo" alt="" src="'+esc(logo())+'"><h1 id="lk-t">StoK bloqueado</h1><p class="lk-acc">@'+esc(name)+(store?' · '+esc(store):'')+'</p>'
 +'<form id="lk-form" autocomplete="off"><input type="text" name="username" autocomplete="username" value="'+esc(name)+'" readonly tabindex="-1" aria-hidden="true" class="lk-hint"><label for="lk-pw">Senha da conta</label><input id="lk-pw" type="password" name="password" autocomplete="current-password" required '+(w||busy?'disabled':'')+'><button class="lk-main" type="submit" '+(w||busy?'disabled':'')+'>'+(busy?'Conferindo…':'Desbloquear')+'</button></form>'
 +(hasBio()?'<button type="button" id="lk-bio" '+(w||busy?'disabled':'')+'>Desbloquear com Windows Hello</button>':'')
 +'<p id="lk-msg" role="alert" class="lk-msg">'+esc(w?'Muitas tentativas erradas. Aguarde '+fmt(w)+' para tentar de novo.':msg)+'</p>'
 +'<p class="lk-note">Bloqueado para proteger os dados. Só quem está no computador, com a senha, abre o app.</p><button type="button" id="lk-out" class="lk-link">Sair e entrar com outra conta</button></div>';
 var f=document.getElementById('lk-form');f.onsubmit=function(e){e.preventDefault();tryPass(f.password.value)};var b=document.getElementById('lk-bio');if(b)b.onclick=tryBio;document.getElementById('lk-out').onclick=out;
 var p=document.getElementById('lk-pw');if(p&&!p.disabled)setTimeout(function(){try{p.focus()}catch(e){}},0);if(w)setTimeout(function(){if(locked&&!busy)render()},1000)}
function lock(why,quiet){if(locked||!active())return false;locked=true;msg='';
 try{if(typeof modal!=='undefined'&&modal.open)modal.close()}catch(e){}document.querySelectorAll('dialog[open]').forEach(function(d){try{d.close()}catch(e){}});
 try{var a=document.activeElement;if(a&&a.blur)a.blur()}catch(e){}
 hideBody();var v=document.getElementById('view');if(v)v.innerHTML='';var box=document.createElement('div');box.id='e99-lock';document.body.appendChild(box);document.body.classList.add('e99-locked');
 obs=new MutationObserver(function(){if(locked)hideBody()});obs.observe(document.body,{childList:true});
 var t=document.querySelector('title');if(t){titleObs=new MutationObserver(setTitle);titleObs.observe(t,{childList:true,characterData:true,subtree:true})}setTitle();
 render();if(!quiet)broadcast('lock');window.__e99LockWhy=why;return true}
function unlock(fromOther){if(!locked)return;locked=false;if(obs)obs.disconnect();if(titleObs)titleObs.disconnect();obs=titleObs=null;
 saved.forEach(function(s){if(!s.inert)s.el.removeAttribute('inert');if(s.aria===null)s.el.removeAttribute('aria-hidden');else s.el.setAttribute('aria-hidden',s.aria);s.el.removeAttribute('data-e99-lk')});saved=[];
 var box=document.getElementById('e99-lock');if(box)box.remove();document.body.classList.remove('e99-locked');document.title='StoK';lastAct=Date.now();hiddenAt=0;
 try{if(authSession&&typeof window.render==='function')window.render()}catch(e){}if(!fromOther)broadcast('unlock')}
function broadcast(t){var m={t:t,at:Date.now(),k:authSession?authSession.storeKey:''};try{if(bc)bc.postMessage(m)}catch(e){}ls(K_EVT,JSON.stringify(m))}
function onMsg(m){if(!m||!authSession||(m.k&&m.k!==authSession.storeKey))return;if(m.t==='lock')lock('outra aba',true);else if(m.t==='unlock')unlock(true)}
try{bc=new BroadcastChannel('e99-lock');bc.onmessage=function(e){onMsg(e.data)}}catch(e){}
addEventListener('storage',function(e){if(e.key===K_EVT&&e.newValue){try{onMsg(JSON.parse(e.newValue))}catch(x){}}});
function failed(){var f=fails();f.n++;if(f.n%5===0){var s=WAITS[Math.min(f.n/5-1,WAITS.length-1)];f.until=Date.now()+s*1000;msg='Senha errada 5 vezes. Aguarde '+fmt(s)+'.'}else msg='Senha incorreta. Tentativa '+(f.n%5)+' de 5.';ls(K_FAIL,JSON.stringify(f))}
async function tryPass(pw){if(busy||!locked||!authSession||waitLeft())return;if(!pw){msg='Digite a senha.';render();return}busy=true;msg='';render();var ok=false;
 try{await authDecrypt(authSession.record,pw);ok=true}catch(e){var m=String(e&&e.message||'');if(/incorret|danificado/i.test(m)||e&&e.name==='OperationError')failed();else msg='Não foi possível conferir a senha aqui. Saia e entre de novo.'}
 busy=false;if(ok){ls(K_FAIL,null);unlock()}else render()}
async function tryBio(){if(busy||!locked||!authSession||waitLeft()||!hasBio())return;busy=true;msg='';render();var ok=false;
 try{var r=authSession.record,u=await bioUnwrap(r);await authOpenWithBits(r,u.bits);ok=true}catch(e){msg=(e&&e.message?String(e.message).replace(/Face ID \/ digital/g,'Windows Hello'):'Windows Hello indisponível.')+' Use a senha.'}
 busy=false;if(ok){ls(K_FAIL,null);unlock()}else render()}
function out(){if(typeof authLogout!=='function')return;unlock(true);Promise.resolve(authLogout()).then(function(){if(authSession)lock('ficou')})}

/* atividade, inatividade e aba oculta */
['pointerdown','pointermove','keydown','wheel','touchstart','scroll'].forEach(function(ev){addEventListener(ev,function(){if(!locked)lastAct=Date.now()},{capture:true,passive:true})});
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden'){hiddenAt=Date.now()}else{if(hiddenAt&&Date.now()-hiddenAt>30000)lock('aba oculta');hiddenAt=0;lastAct=Date.now()}});
function tick(){if(!active()){if(locked&&(!authSession||!enabled()))unlock(true);return}if(locked){setTitle();return}
 if(hiddenAt&&Date.now()-hiddenAt>30000){lock('aba oculta');return}if(Date.now()-lastAct>minutes()*60000)lock('inatividade')}
setInterval(tick,1000);
/* teclado: Ctrl+L bloqueia; bloqueado, nada fora da tela de bloqueio recebe teclas */
addEventListener('keydown',function(e){if(locked){var box=document.getElementById('e99-lock'),inside=!!(box&&box.contains(e.target)),combo=(e.ctrlKey||e.metaKey||e.altKey)&&!/^[acvxz]$/i.test(e.key);
  if(!inside||combo){e.preventDefault();e.stopImmediatePropagation();var p=document.getElementById('lk-pw');if(p&&!p.disabled)p.focus()}return}
 if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&(e.key==='l'||e.key==='L')&&active()){e.preventDefault();e.stopImmediatePropagation();lock('atalho')}},true);
/* notificações do sistema sem conteúdo enquanto bloqueado */
function clean(t,o){if(!locked)return [t,o];o=Object.assign({},o||{});o.body='Nova atividade. Desbloqueie o app para ver.';return ['StoK',o]}
try{if(window.ServiceWorkerRegistration&&ServiceWorkerRegistration.prototype.showNotification){var sn=ServiceWorkerRegistration.prototype.showNotification;ServiceWorkerRegistration.prototype.showNotification=function(t,o){var a=clean(t,o);return sn.call(this,a[0],a[1])}}}catch(e){}
try{if(typeof window.Notification==='function'){var N0=window.Notification;var N1=function(t,o){var a=clean(t,o);return new N0(a[0],a[1])};N1.prototype=N0.prototype;Object.defineProperty(N1,'permission',{get:function(){return N0.permission}});N1.requestPermission=function(){return N0.requestPermission.apply(N0,arguments)};window.Notification=N1}}catch(e){}

/* abrir/recarregar com sessão lembrada: entrou sem digitar a senha → bloqueia */
function markManual(){manualAt=Date.now()}
document.addEventListener('submit',function(e){var f=e.target;if(f&&f.id!=='lk-form')markManual()},true);
document.addEventListener('click',function(e){var t=e.target&&e.target.closest?e.target.closest('#auth-screen button,#recovery-enter,#cloud-pull button'):null;if(t)markManual()},true);
if(typeof authEnter==='function'){var enterBefore=authEnter;authEnter=function(){var r=enterBefore.apply(this,arguments);lastAct=Date.now();if(authSession&&Date.now()-manualAt>20000)setTimeout(function(){lock('sessão lembrada',true)},0);return r}}

/* botão "Bloquear agora" no topo (só PC) */
function addBtn(){var t=document.querySelector('header .account-tools');if(!t||document.getElementById('e99-lock-now'))return;var b=document.createElement('button');b.id='e99-lock-now';b.type='button';b.className='e99-lock-now';b.title='Bloquear agora (Ctrl+L)';b.textContent='🔒 Bloquear';b.onclick=function(){lock('botão')};t.insertBefore(b,t.firstChild)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',addBtn);else addBtn();

/* Minha conta → Bloqueio no computador */
function panel(){var g=isGestor(),on=ls(K_ON)!=='off',m=minutes();var opts=[1,5,10,15].map(function(x){return '<option value="'+x+'"'+(x===m?' selected':'')+'>'+x+' min</option>'}).join('');
 return '<div class="grid2"><div class="panel help" id="e99-lock-panel"><h2>🔒 Bloqueio no computador</h2><p>No computador, o app se bloqueia sozinho quando fica sem uso, quando a janela fica minimizada por mais de 30 s e ao abrir de novo. Para abrir: senha da conta ou Windows Hello. Atalho: Ctrl+L.</p>'
 +'<label class="lk-row"><input type="checkbox" id="lk-on" '+(on?'checked':'')+' '+(g?'':'disabled')+' onchange="e99Lock.setOn(this.checked)"> Bloqueio ligado</label>'
 +'<label class="lk-row">Bloquear após <select id="lk-min" '+(g?'':'disabled')+' onchange="e99Lock.setMin(this.value)">'+opts+'</select> sem uso</label>'
 +(g?'':'<p class="small">Só o gestor muda esta opção.</p>')+'<button type="button" onclick="e99Lock.lock()">Bloquear agora</button><p class="small">Um navegador não consegue ver programas de acesso remoto (AnyDesk, TeamViewer); o bloqueio impede o uso sem a senha.</p></div></div>'}
if(typeof renderAccount==='function'){var raB=renderAccount;renderAccount=function(){var h=raB.apply(this,arguments);return isPC()?h+panel():h}}

window.e99Lock={lock:function(){return lock('botão')},unlock:function(){},isLocked:function(){return locked},active:active,minutes:minutes,
 setOn:function(v){if(!isGestor()){typeof notify==='function'&&notify('Só o gestor muda o bloqueio.');return false}ls(K_ON,v?'on':'off');return true},
 setMin:function(v){if(!isGestor())return false;v=Number(v);if([1,5,10,15].indexOf(v)<0)return false;ls(K_MIN,String(v));return true},
 _touch:function(){lastAct=Date.now()},_tick:tick};
})();
