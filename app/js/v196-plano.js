/* v196 · base do plano da loja (inerte): estado da assinatura lendo contas/{contaId}
   quando existir. v200 · vira a aba "Minha loja" na navegação principal, para toda a
   equipe (decisão do dono em 15/12/2026, contra a recomendação de esconder em Minha
   conta só para o gestor). Só informa, nunca bloqueia: sem preço, sem botão de
   cobrança e sem linguagem de venda enquanto a titularidade não se resolve. As regras
   de contas/ só deixam o dono ler e ainda não foram publicadas no Firebase, então
   esta versão não lê a nuvem: nome da loja + uso interno + contas cadastradas
   (membros já sincronizados neste aparelho, quando houver). */
(function(){
'use strict';
var ESTADOS={
  interno:{rotulo:'Uso interno',texto:'Esta loja usa o StoK sem cobrança e sem vencimento.'},
  pendente:{rotulo:'Pagamento pendente',texto:'Confirmando pagamento… assim que o pagamento for confirmado, o plano libera sozinho.'},
  pago:{rotulo:'Plano ativo',texto:'Assinatura em dia.'},
  recusado:{rotulo:'Pagamento recusado',texto:'O pagamento não foi aprovado. Tente de novo ou fale com o suporte.'},
  vencido:{rotulo:'Plano vencido',texto:'O plano venceu. Os dados continuam visíveis; renove para voltar a sincronizar a equipe.'}
};
function estadoPlano(conta,agora){
  if(!conta||conta.status==='interno'||!conta.status)return 'interno';
  if(conta.status==='pago'&&conta.valido_ate&&conta.valido_ate<(agora||Date.now()))return 'vencido';
  return ESTADOS[conta.status]?conta.status:'interno';
}
function fmtValor(centavos){
  if(!isFinite(centavos))return 'R$ —';
  return 'R$ '+(centavos/100).toFixed(2).replace('.',',');
}
function e(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
/* dados: {loja, contas (número ou null), atualizado (ms ou null)} — só leitura. */
function renderLoja(d){
  d=d||{};
  var contas=(typeof d.contas==='number'&&isFinite(d.contas)&&d.contas>0)
    ? '<p><strong>'+d.contas+(d.contas===1?' conta cadastrada':' contas cadastradas')+'</strong></p>'
    : '<p class="small">Não foi possível atualizar a contagem de contas agora. O resto do app funciona normalmente.</p>';
  var atualizado=d.atualizado
    ? '<p class="small">Última atualização dos dados desta loja: '+e(new Date(d.atualizado).toLocaleString('pt-BR'))+'.</p>'
    : '';
  return '<div class="hero"><div><h1>Minha <span class="accent-word">loja</span></h1></div></div>'
    +'<div class="panel v196-plano" id="v200-loja"><h2>'+e(d.loja||'Minha loja')+'</h2>'
    +'<p><strong>Uso interno · sem vencimento</strong></p>'
    +'<p class="small">'+ESTADOS.interno.texto+'</p>'
    +contas+atualizado
    +'<p class="small">Suporte: <a href="mailto:stok99.app@gmail.com">stok99.app@gmail.com</a></p></div>';
}
if(typeof module!=='undefined'&&module.exports){module.exports={ESTADOS:ESTADOS,estadoPlano:estadoPlano,fmtValor:fmtValor,renderLoja:renderLoja};return}
/* aba na navegação principal, para todos os perfis (gestor, estoque e auxiliar) */
if(typeof labels==='object'&&!labels.loja){labels.loja='Minha loja';if(typeof icons==='object')icons.loja='⌂'}
window.extraPages=window.extraPages||{};
window.extraPages.loja=function(){
  var contas=null;
  try{var m=window.e99CloudMembers?window.e99CloudMembers():null;if(m&&m.length)contas=m.length}catch(x){}
  return renderLoja({
    loja:authSession&&authSession.payload?authSession.payload.store:'',
    contas:contas,
    atualizado:(typeof state!=='undefined'&&state&&state.updated)||null
  });
};
/* Minha conta não duplica a tela: só aponta para a aba. */
var rd=render;render=function(){var r=rd.apply(this,arguments);try{
  if(typeof authSession!=='undefined'&&authSession&&page==='account'&&!document.getElementById('v200-loja-link')){
    var view=document.getElementById('view');
    if(view)view.insertAdjacentHTML('beforeend',
      '<div class="panel v196-plano" id="v200-loja-link"><h2>Minha loja</h2>'
      +'<p class="small">Uso interno · sem vencimento. Os dados da loja ficam na aba Minha loja.</p>'
      +'<div class="row toolbar"><button type="button" onclick="go(\'loja\')">Abrir Minha loja</button></div></div>');
  }}catch(e){}return r};
})();
