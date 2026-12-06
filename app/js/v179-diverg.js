/* v179 (pedido do dono): ao colocar uma NF "Em divergência" (por qualquer caminho: botão rápido, editor, conferência),
   abre a janela "E-mail para o faturamento" com o modelo pronto. Nada é enviado sozinho.
   E-mail do faturamento: Minha conta (só gestor edita), salvo em state.billingEmail (vai junto com os dados da loja/sincronização).
   window.e99Fat.open(nfId) reabre o modelo (botão "E-mail ao faturamento" na linha da NF em divergência). */
(function(W){'use strict';
var FATURAMENTO_EMAIL_PADRAO='vinicius.duarte@lojasg.com.br';/* preencher com o e-mail do faturamento quando o dono mandar */
var DIV='Em divergência',RE=/^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]+$/;
function E(s){return typeof esc==='function'?esc(s):String(s==null?'':s).replace(/[&<>"']/g,function(c){return '&#'+c.charCodeAt(0)+';'})}
function st(){try{return state}catch(e){return null}}
function isGestor(){try{return !!(authSession&&authSession.payload&&authSession.payload.role==='gestor')}catch(e){return false}}
function email(){var s=st(),v=s&&typeof s.billingEmail==='string'?s.billingEmail.trim():'';return v||FATURAMENTO_EMAIL_PADRAO}
function who(){try{var t=W.e99Team&&W.e99Team.get();if(t&&t.name)return String(t.name).slice(0,60)}catch(e){}try{return authSession.record.login}catch(e){return ''}}
function br(d){return /^\d{4}-\d{2}-\d{2}/.test(d||'')?d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4):''}
function money(v){var n=Number(v);return v!==''&&v!=null&&isFinite(n)?n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'}):''}
function model(n){var num=String(n.number||''),sup=String(n.supplier||'').trim();
  var subj='Divergência na NF '+num+(sup?' — '+sup:'');
  var L=['Olá, equipe do faturamento,','','Tudo bem? Recebemos a nota fiscal abaixo e ela ficou em divergência na conferência. Poderiam, por gentileza, nos informar qual é a divergência desta NF e como devemos proceder?','',
    '• NF: '+num];
  if(sup)L.push('• Fornecedor: '+sup);
  if(n.emissionDate)L.push('• Emissão: '+(br(n.emissionDate)||n.emissionDate));
  if(n.date)L.push('• Recebimento: '+br(n.date)+(n.arrivalTime?' às '+n.arrivalTime:''));
  var val=money(n.totalValue);if(val)L.push('• Valor: '+val);
  if(+n.volumes)L.push('• Volumes: '+n.volumes);
  var it=(n.items||[]).filter(function(i){return i&&i.description}).slice(0,20);
  if(it.length){L.push('','Itens:');it.forEach(function(i){L.push('- '+String(i.description).slice(0,120)+(i.quantity?' · nota: '+i.quantity:'')+(i.received!=null&&i.received!==''?' · recebido: '+i.received:''))});if((n.items||[]).length>20)L.push('- … e mais '+((n.items.length)-20)+' item(ns)')}
  if(n.notes&&String(n.notes).trim())L.push('','Observação da conferência: '+String(n.notes).trim().slice(0,1500));
  L.push('','Ficamos no aguardo. Obrigado!','',who(),'StoK · Estoque 99');
  return {to:email(),subject:subj,body:L.join('\n')}}
var cur=null;
function mailto(m){return 'mailto:'+encodeURIComponent(m.to||'').replace(/%40/g,'@')+'?subject='+encodeURIComponent(m.subject)+'&body='+encodeURIComponent(m.body)}
function full(m){return 'Assunto: '+m.subject+'\n\n'+m.body}
function toast(s){try{notify(s)}catch(e){}}
async function copy(){if(!cur)return false;var t=full(cur),ok=false;try{await navigator.clipboard.writeText(t);ok=true}catch(e){try{var a=document.createElement('textarea');a.value=t;a.setAttribute('readonly','');a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.select();ok=document.execCommand('copy');a.remove()}catch(x){}}
  W.__e99FatCopied=ok?t:'';toast(ok?'Texto copiado.':'Não foi possível copiar.');return ok}
async function share(){if(!cur)return;if(navigator.share){try{await navigator.share({title:cur.subject,text:cur.body});return}catch(e){if(e&&e.name==='AbortError')return}}return copy()}
function close(){var d=document.getElementById('fat-dlg');if(d){try{d.close()}catch(e){}d.remove()}cur=null}
function open(id){var s=st();if(!s)return;var n=(s.nfs||[]).find(function(x){return x.id===id});if(!n)return;close();cur=model(n);
  var d=document.createElement('dialog');d.id='fat-dlg';d.className='fat-dlg';d.setAttribute('aria-labelledby','fat-title');
  d.innerHTML='<div class="fat-wrap"><h2 id="fat-title">E-mail para o faturamento</h2>'
   +(cur.to?'':'<p class="fat-warn" role="note">Cadastre o e-mail do faturamento em Minha conta.</p>')
   +'<dl class="fat-meta"><dt>Para</dt><dd id="fat-to">'+E(cur.to||'—')+'</dd><dt>Assunto</dt><dd id="fat-subj">'+E(cur.subject)+'</dd></dl>'
   +'<pre class="fat-body" id="fat-body" tabindex="0">'+E(cur.body)+'</pre>'
   +'<div class="fat-actions"><a class="primary fat-btn" id="fat-mail" href="'+E(mailto(cur))+'">Abrir no e-mail</a>'
   +'<button type="button" class="fat-btn" id="fat-copy">Copiar texto</button><button type="button" class="fat-btn" id="fat-share">Compartilhar</button>'
   +'<button type="button" class="fat-btn" id="fat-later">Agora não</button></div></div>';
  document.body.appendChild(d);
  d.querySelector('#fat-copy').onclick=copy;d.querySelector('#fat-share').onclick=share;d.querySelector('#fat-later').onclick=close;
  d.addEventListener('cancel',function(ev){ev.preventDefault();close()});
  try{d.showModal()}catch(e){d.setAttribute('open','')}}
/* Detecta a passagem para "Em divergência" em qualquer save() feito por gesto do usuário */
var prev={},lastGesture=0,prevState=null,prevSess=null;
function sess(){try{return authSession}catch(e){return null}}
function snap(){var s=st(),m={};prevState=s;prevSess=sess();((s&&s.nfs)||[]).forEach(function(n){if(n&&n.id)m[n.id]=n.status});prev=m}
['pointerdown','keydown','submit','click'].forEach(function(t){document.addEventListener(t,function(){lastGesture=Date.now()},true)});
function hook(){if(typeof W.save!=='function'||W.save.__fat)return false;var orig=W.save;
  var wrapped=function(){var s=st(),hit=null;try{if(Date.now()-lastGesture<20000&&s===prevState&&sess()===prevSess){var c=((s&&s.nfs)||[]).filter(function(n){return n&&n.status===DIV&&prev[n.id]!==DIV});if(c.length===1)hit=c[0].id}}catch(e){}
    snap();var r=orig.apply(this,arguments);if(hit){Promise.resolve(r).then(function(){setTimeout(function(){open(hit)},120)},function(){})}return r};
  wrapped.__fat=1;W.save=wrapped;try{save=wrapped}catch(e){}return true}
hook();snap();
setInterval(function(){if(!(W.save&&W.save.__fat))hook();if(Date.now()-lastGesture>20000||st()!==prevState||sess()!==prevSess)snap()},1500);
/* Minha conta: campo do e-mail do faturamento (só gestor edita) */
function panel(){var v=email(),g=isGestor();
  return '<div class="grid2"><div class="panel help" id="fat-pref"><h2>E-mail do faturamento</h2><p class="small">Usado no modelo de e-mail quando uma NF fica em divergência.'+(g?'':' Só o gestor altera.')+'</p>'
   +'<form id="fat-form" onsubmit="e99Fat.saveEmail(event)"><label>E-mail do faturamento<input type="email" name="billingEmail" id="fat-email" autocomplete="off" maxlength="120" value="'+E(v)+'"'+(g?'':' readonly')+'></label>'
   +(g?'<button type="submit" class="primary">Salvar</button>':'')+'</form></div></div>'}
async function saveEmail(ev){if(ev)ev.preventDefault();if(!isGestor()){toast('Só o gestor altera.');return}var i=document.getElementById('fat-email'),v=(i&&i.value||'').trim();
  if(v&&!RE.test(v)){toast('E-mail inválido.');return}var s=st();if(!s)return;s.billingEmail=v.slice(0,120);try{await W.save()}catch(e){}toast(v?'E-mail do faturamento salvo.':'E-mail do faturamento apagado.')}
try{if(typeof renderAccount==='function'){var raF=renderAccount;renderAccount=function(){return raF.apply(this,arguments)+panel()}}}catch(e){}
W.e99Fat={open:open,close:close,copy:copy,share:share,saveEmail:saveEmail,model:function(id){var s=st(),n=s&&(s.nfs||[]).find(function(x){return x.id===id});return n?model(n):null},mailto:function(){return cur?mailto(cur):''},email:email};
})(window);
