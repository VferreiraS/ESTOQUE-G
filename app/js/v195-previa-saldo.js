/* v195 · prévia de saldo (sugestão da revisão do Claude ao upgrade).
   O StoK não tem saldo por produto nem movimentação entrada/saída; o lugar
   onde há quantidade atual conhecida e editável é a conferência física da NF
   (Esperado × Recebido) e o campo Volumes da NF. Aqui a prévia é só exibição:
   mostra o efeito antes de salvar ("Esperado 48 → recebido 36 · faltam 12"),
   sem bloquear, sem gravar nada e sem tocar no fluxo. A contagem cega de
   volumes (conf.js) fica de fora de propósito: lá a quantidade da nota não
   pode aparecer. */
(function(){
'use strict';
function fmt(n){var s=(Math.round(n*10000)/10000).toFixed(4).replace(/\.?0+$/,'');
  var p=s.split('.');p[0]=p[0].replace(/\B(?=(\d{3})+(?!\d))/g,'.');
  return p.join(',')}
function previa(esperado,recebido){
  if(!isFinite(esperado)||recebido===''||recebido==null)return null;
  var r=Number(String(recebido).replace(',','.'));
  if(!isFinite(r))return{estado:'alerta',texto:'⚠ Quantidade inválida — confira o valor digitado.'};
  if(r<0)return{estado:'alerta',texto:'⚠ Quantidade negativa ('+fmt(r)+') — confira antes de salvar.'};
  var dif=Math.round((r-esperado)*10000)/10000;
  var base='Esperado '+fmt(esperado)+' → recebido '+fmt(r);
  if(dif===0)return{estado:'ok',texto:'✓ '+base+' · confere.'};
  if(dif<0)return{estado:'falta',texto:'⚠ '+base+' · faltam '+fmt(-dif)+'.'};
  return{estado:'sobra',texto:'⚠ '+base+' · sobram '+fmt(dif)+'.'}}
function previaVolumes(original,novo){
  if(novo===''||novo==null)return null;
  var o=Number(original),n=Number(String(novo).replace(',','.'));
  if(!isFinite(o)||!isFinite(n))return{estado:'alerta',texto:'⚠ Volumes inválidos — confira o valor digitado.'};
  if(n<0)return{estado:'alerta',texto:'⚠ Volumes negativos ('+fmt(n)+') — confira antes de salvar.'};
  if(n===o)return null;
  var dif=Math.round((n-o)*10000)/10000;
  return{estado:'info',texto:'Volumes: '+fmt(o)+' → '+fmt(n)+' ('+(dif>0?'+':'−')+fmt(Math.abs(dif))+') ao salvar.'}}
if(typeof module!=='undefined'&&module.exports){module.exports={previa:previa,previaVolumes:previaVolumes,fmt:fmt};return}
function caixa(input){
  var el=input.parentNode.querySelector(':scope > .v195-previa');
  if(!el){el=document.createElement('p');el.className='v195-previa small';
    el.setAttribute('aria-live','polite');input.parentNode.appendChild(el)}
  return el}
function mostrar(input,res){
  var el=caixa(input);
  var txt=res?res.texto:'';
  if(el.textContent!==txt)el.textContent=txt;
  var cls='v195-previa small'+(res?' v195-'+res.estado:'');
  if(el.className!==cls)el.className=cls;
  el.hidden=!res}
function ligar(input,calcular){
  if(input.dataset.v195)return;input.dataset.v195='1';
  var upd=function(){mostrar(input,calcular())};
  input.addEventListener('input',upd);upd()}
function varrer(){
  document.querySelectorAll('.receipt-item').forEach(function(item){
    var input=item.querySelector('input[type="number"]');if(!input||input.dataset.v195)return;
    var m=/Esperado:\s*([\d.,]+)/.exec(item.textContent||'');if(!m)return;
    var esperado=Number(m[1].replace(',','.'));
    if(!isFinite(esperado))return;
    ligar(input,function(){return previa(esperado,input.value)})});
  document.querySelectorAll('#editor input[name="volumes"]').forEach(function(input){
    if(input.dataset.v195)return;
    var original=input.defaultValue;
    ligar(input,function(){return previaVolumes(original,input.value)})})}
var timer=0;
function agendar(){clearTimeout(timer);timer=setTimeout(varrer,80)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',varrer);
else varrer();
new MutationObserver(agendar).observe(document.documentElement,{childList:true,subtree:true});
})();
