(function(){
'use strict';
/* v201 · entrada no padrão das 7 funções (vídeo @buzzep.ia), só o que é real no StoK:
   1) sem abas e sem cadastro na entrada (contas só pelo gestor, v127; "Primeiro acesso
      do dono" num aparelho vazio continua, é o caminho do dono);
   2) Google/Apple NÃO entram: não há esses provedores no StoK (nunca botão falso);
   3) "Continuar com e-mail" revela o formulário real (login/@/e-mail + senha);
   4) menos texto e sem caixa branca; 5) arte full-bleed da identidade StoK, botões
      embaixo, logo vigente, tema escuro, toque 44px+;
   6) Privacidade/Termos no rodapé (já existiam, mantidos curtos);
   7) etiqueta "Último uso" guardada só neste aparelho (sem dado pessoal novo).
   Só visual/de entrada: nenhuma regra de negócio, nada cobra. */
var KEY='lojasg.estoque99.ultimo-metodo';
function lastMethod(){try{return localStorage.getItem(KEY)}catch(e){return null}}
function markEmail(){try{localStorage.setItem(KEY,'email')}catch(e){}}
var open=false;
/* testes antigos (localhost) abrem direto o formulário, como v127/v141; produção sempre vê o botão */
try{open=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&localStorage.getItem('e99-test-noentrada')==='1'}catch(e){}
function tidy(){try{
  var box=document.getElementById('auth-screen');if(!box||box.hidden)return;
  var card=box.querySelector('.auth-card');if(!card)return;
  var form=document.getElementById('auth-form');
  var plainLogin=form&&typeof authMode!=='undefined'&&authMode==='login'&&!authPending&&!authRecoveryShow;
  box.classList.add('v201');
  if(!card.querySelector('.v201-hero')){
    var hero=document.createElement('div');hero.className='v201-hero';hero.setAttribute('aria-hidden','true');
    hero.innerHTML='<div class="v201-shelves"></div>';
    card.insertBefore(hero,card.firstChild);
    var brand=card.querySelector('.brand');if(brand)hero.appendChild(brand);
  }
  var bottom=card.querySelector('.v201-bottom');
  if(!bottom){bottom=document.createElement('div');bottom.className='v201-bottom';card.appendChild(bottom)}
  Array.prototype.slice.call(card.children).forEach(function(el){
    if(el!==bottom&&!el.classList.contains('v201-hero')&&el.id!=='auth-sheet')bottom.appendChild(el);
  });
  ['.e99-landing-auth'].forEach(function(sel){var el=box.querySelector(sel);if(el&&el.parentNode!==bottom)bottom.appendChild(el)});
  if(!plainLogin){box.classList.add('v201-open');return}
  var sub=bottom.querySelector('.subtitle');if(sub)sub.remove();
  var foot=bottom.querySelector('.auth-foot');if(foot)foot.remove();
  if(typeof authError!=='undefined'&&authError)open=true;
  var gate=bottom.querySelector('.v201-gate');
  if(!gate){
    gate=document.createElement('div');gate.className='v201-gate';
    var btn=document.createElement('button');btn.type='button';btn.className='v201-email';
    btn.style.setProperty('background','#fff','important');btn.style.setProperty('background-image','none','important');btn.style.setProperty('color','#111','important');
    btn.innerHTML='<span>Continuar com e-mail</span>'+(lastMethod()==='email'?'<span class="v201-badge">Último uso</span>':'');
    btn.addEventListener('click',function(){
      open=true;markEmail();box.classList.add('v201-open');
      var li=document.querySelector('#auth-form input[name=login]');if(li)li.focus();
    });
    gate.appendChild(btn);
    var bio=form.querySelector('.bio-login');if(bio)gate.appendChild(bio);
    bottom.insertBefore(gate,form);
  }
  box.classList.toggle('v201-open',open);
}catch(e){}}
var rA=renderAuth;renderAuth=function(){var r=rA.apply(this,arguments);tidy();return r};
var eA=authEnter;authEnter=function(){markEmail();return eA.apply(this,arguments)};
var box=document.getElementById('auth-screen');
if(box&&window.MutationObserver)new MutationObserver(tidy).observe(box,{childList:true,subtree:true});
tidy();
})();
