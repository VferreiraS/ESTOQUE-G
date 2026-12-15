/* v196 · tela Plano (base SaaS, inerte): mostra o estado da assinatura da loja
   (interno/pendente/pago/recusado/vencido) lendo contas/{contaId} quando existir.
   Sem integração de pagamento: botão com valor placeholder, desabilitado, e retorno
   "confirmando pagamento" só como estado visual. Nada é cobrado nem gravado. */
(function(){
'use strict';
var ESTADOS={
  interno:{rotulo:'Plano interno',texto:'Esta loja usa o StoK sem cobrança e sem vencimento.'},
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
if(typeof module!=='undefined'&&module.exports){module.exports={ESTADOS:ESTADOS,estadoPlano:estadoPlano,fmtValor:fmtValor};return}
function cardHTML(conta){
  var est=estadoPlano(conta),e=ESTADOS[est];
  var ate=conta&&conta.valido_ate?'<p class="small">Válido até '+new Date(conta.valido_ate).toLocaleDateString('pt-BR')+'.</p>':'';
  return '<div class="panel v196-plano" id="v196-plano"><h2>Plano</h2>'
    +'<p><strong>'+e.rotulo+'</strong></p><p class="small">'+e.texto+'</p>'+ate
    +'<div class="row toolbar"><button type="button" disabled title="Cobrança ainda não ativada">Pagar '+fmtValor(conta&&conta.valor_centavos)+'</button></div>'
    +'<p class="small">Cobrança ainda não ativada.</p></div>';
}
var rd=render;render=function(){var r=rd.apply(this,arguments);try{
  if(typeof authSession!=='undefined'&&authSession&&page==='account'&&!document.getElementById('v196-plano')){
    var view=document.getElementById('view');if(view)view.insertAdjacentHTML('beforeend',cardHTML(null));
  }}catch(e){}return r};
})();
