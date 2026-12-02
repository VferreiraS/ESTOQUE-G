/* v180 · (1) chave de acesso NF-e (44 dígitos): dígito verificador (módulo 11, pesos 2 a 9 da direita para a esquerda)
   e extração de UF, ano/mês, CNPJ, modelo, série e número; preenche só campos vazios da NF (não sobrescreve o que a pessoa digitou).
   (2) busca tolerante a erro de digitação na busca geral (MiniSearch 7.2.0, MIT, carregado sob demanda; a busca antiga continua como reserva). */
(function(){'use strict';var W=window,D=document;
var UF={'11':'RO','12':'AC','13':'AM','14':'RR','15':'PA','16':'AP','17':'TO','21':'MA','22':'PI','23':'CE','24':'RN','25':'PB','26':'PE','27':'AL','28':'SE','29':'BA','31':'MG','32':'ES','33':'RJ','35':'SP','41':'PR','42':'SC','43':'RS','50':'MS','51':'MT','52':'GO','53':'DF'};
function so(v){return String(v==null?'':v).replace(/\D/g,'')}
function dv(k43){var sum=0,w=2;for(var i=k43.length-1;i>=0;i--){sum+=Number(k43.charAt(i))*w;w=w===9?2:w+1}var r=sum%11;return r<2?0:11-r}
function valida(k){k=so(k);return k.length===44&&dv(k.slice(0,43))===Number(k.charAt(43))}
function extrai(k){k=so(k);if(k.length!==44)return null;
  return {uf:UF[k.slice(0,2)]||'',ufCode:k.slice(0,2),ano:'20'+k.slice(2,4),mes:k.slice(4,6),emissionMonth:'20'+k.slice(2,4)+'-'+k.slice(4,6),cnpj:k.slice(6,20),modelo:k.slice(20,22),
    series:String(Number(k.slice(22,25))),number:String(Number(k.slice(25,34))),tpEmis:k.slice(34,35),codigo:k.slice(35,43),dv:k.charAt(43),valida:valida(k)}}
W.e99Chave={valida:valida,extrai:extrai,dv:function(k43){return dv(so(k43))}};

/* ---------- editor da NF ---------- */
var MSG='Chave inválida (dígito verificador)';
function warn(form,on){var el=form&&form.querySelector('#v180-chave-aviso');var inp=form&&form.elements.namedItem('accessKey');if(!inp)return;
  if(on){if(!el){el=D.createElement('p');el.id='v180-chave-aviso';el.className='v180-aviso';el.setAttribute('role','alert');inp.insertAdjacentElement('afterend',el)}el.textContent=MSG;inp.setAttribute('aria-invalid','true')}
  else{if(el)el.remove();inp.removeAttribute('aria-invalid')}}
function fillEmpty(form,k){var x=extrai(k);if(!x||!x.valida)return 0;var map={number:x.number,series:x.series,cnpj:x.cnpj,emissionMonth:x.emissionMonth,issuerUF:x.uf},n=0;
  Object.keys(map).forEach(function(name){var el=form.elements.namedItem(name);if(el&&!String(el.value||'').trim()&&map[name]){el.value=map[name];n++}});return n}
if(typeof W.nfApplyScan==='function'){var orig=W.nfApplyScan;
  W.nfApplyScan=function(){var form=D.getElementById('editor'),inp=form&&form.elements.namedItem('accessKey');if(!inp)return orig.apply(this,arguments);
    var k=so(inp.value);if(k.length===44&&!valida(k)){warn(form,true);try{nfScanMessage(MSG+'. Confira os 44 dígitos ou bipe novamente.')}catch(e){}return false}
    warn(form,false);
    /* guarda o que a pessoa já digitou: a leitura só preenche campos vazios */
    var keep={};['number','series','cnpj','emissionMonth','issuerUF'].forEach(function(n){var el=form.elements.namedItem(n);if(el&&String(el.value||'').trim())keep[n]=el.value});
    var r=orig.apply(this,arguments);var f2=D.getElementById('editor');
    if(f2===form&&r!==false){Object.keys(keep).forEach(function(n){var el=form.elements.namedItem(n);if(el)el.value=keep[n]});fillEmpty(form,k)}
    return r}}
D.addEventListener('input',function(e){var t=e.target;if(!t||t.name!=='accessKey'||!t.form||t.form.id!=='editor')return;var k=so(t.value);if(k.length<44)warn(t.form,false)},true);

/* ---------- busca tolerante (MiniSearch) ---------- */
var idx=null,sig='';
function norm(v){return String(v==null?'':v).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase()}
function aux(){return !!(W.isAux&&W.isAux())}
function docs(){var S=W.state||(typeof state!=='undefined'?state:null),out=[];if(!S)return out;
  (S.nfs||[]).forEach(function(n){out.push({id:'nf:'+n.id,k:'nf',rid:n.id,t:['nf',n.number,n.supplier,n.cnpj,n.accessKey,n.status].join(' '),it:(n.items||[]).map(function(i){return [i.description,i.code,i.ean].join(' ')}).join(' ')})});
  (S.plans||[]).forEach(function(p){out.push({id:'plan:'+p.id,k:'plan',rid:p.id,t:p.title||'',it:(p.activities||[]).map(function(a){return [a.title,a.owner,a.notes].join(' ')}).join(' ')})});
  if(!aux())(S.team||[]).forEach(function(t){out.push({id:'team:'+t.id,k:'team',rid:t.id,t:[t.name,t.role].join(' '),it:''})});
  return out}
function build(){if(typeof W.MiniSearch!=='function')return null;var d=docs(),s=d.length+'|'+d.map(function(x){return x.id+x.t.length+x.it.length}).join(',').length+'|'+JSON.stringify(d).length;
  if(idx&&s===sig)return idx;sig=s;idx=new W.MiniSearch({fields:['t','it'],storeFields:['k','rid'],processTerm:function(w){w=norm(w);return w||null},
    searchOptions:{prefix:true,fuzzy:0.2,boost:{t:2},combineWith:'AND'}});idx.addAll(d);return idx}
W.e99Fuzzy=function(q){var out={nfs:[],plans:[],team:[]};try{var m=build();if(!m||!String(q||'').trim())return out;
  m.search(String(q)).forEach(function(r){if(r.k==='nf')out.nfs.push(r.rid);else if(r.k==='plan')out.plans.push(r.rid);else if(r.k==='team')out.team.push(r.rid)})}catch(e){}return out};
W.e99FuzzyLoad=function(){if(typeof W.MiniSearch==='function')return Promise.resolve(true);if(!W.e99Need)return Promise.resolve(false);return W.e99Need('minisearch').then(function(){return true},function(){return false})};
})();
