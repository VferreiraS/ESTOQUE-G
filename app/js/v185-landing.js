/* v185 · link para a página de apresentação (landing/) no menu, no "Mais" do celular e na tela de entrar.
   A landing fica fora do cache do app (sw.js); o app segue funcionando offline. Abre na mesma aba. */
(function(){
  var HREF='landing/',TXT='Conheça o StoK';
  function mk(cls,arrow){var a=document.createElement('a');a.href=HREF;a.className='e99-landing-link '+cls;a.textContent=TXT;var ar=document.createElement('span');ar.className='e99-arrow';ar.setAttribute('aria-hidden','true');ar.textContent=arrow?'→':'↗';a.appendChild(ar);a.setAttribute('data-v185','landing');return a}
  function put(){
    fx();
    try{
      var nav=document.getElementById('nav');
      if(nav&&typeof authSession!=='undefined'&&authSession&&!nav.querySelector('.e99-landing-link'))nav.appendChild(mk('e99-landing-nav',false));
      var mm=document.querySelector('#view .mobile-options');
      if(mm&&!mm.querySelector('.e99-landing-link'))mm.insertBefore(mk('e99-landing-more',true),mm.querySelector('button[onclick^="checkSiteUpdate"]'));
      var card=document.querySelector('#auth-screen .auth-card');
      if(card&&!card.querySelector('.e99-landing-link')){var p=document.createElement('p');p.className='e99-landing-auth';p.appendChild(mk('e99-landing-login',true));var f=card.querySelector('.auth-foot');card.insertBefore(p,f||null)}
    }catch(e){}
  }

  /* v185 · efeitos da landing, em JS simples: palco com o logo 3D (pôster estático primeiro), laser, faixa corrida,
     barra de progresso e grão. Conteúdo sempre visível ao carregar (lição da v171); nada recebe toque; "menos movimento" respeitado. */
  var RM=window.matchMedia?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
  var COARSE=window.matchMedia?matchMedia('(pointer: coarse)').matches:false;
  function gl2(){try{return !!(window.WebGL2RenderingContext&&document.createElement('canvas').getContext('webgl2'))}catch(e){return false}}
  function weak(){var n=navigator;return (n.hardwareConcurrency||8)<=2||(n.deviceMemory&&n.deviceMemory<=2)||(n.connection&&n.connection.saveData)}
  var mounts=[],mod=null,can3d=null;
  /* v190: logo 3D (prateleira) desligado: o logo vigente é o do dono (v188/v189, icons/stok.svg) */
  function want3d(){return false;if(can3d===null)can3d=!RM.matches&&!weak()&&gl2()&&!/[?&]no3d\b/.test(location.search);return can3d&&!RM.matches}
  function stage(where,cls){
    if(!where||where.querySelector('.e99-stage'))return;
    var s=document.createElement('div');s.className='e99-stage '+cls;s.setAttribute('aria-hidden','true');
    s.innerHTML='<img class="e99-stage-poster" alt="" src="icons/stok.svg" decoding="async"><span class="e99-laser"></span>';
    where.insertBefore(s,where.firstChild);
    if(!want3d())return;
    var start=function(){if(!s.isConnected)return;(mod||(mod=import('./v185-3d.mjs'))).then(function(m){if(!s.isConnected||RM.matches)return;var off=m.mount(s,{low:COARSE});mounts.push({el:s,off:off})}).catch(function(){can3d=false})};
    if('requestIdleCallback' in window)requestIdleCallback(start,{timeout:1500});else setTimeout(start,400);
  }
  function sweep(){mounts=mounts.filter(function(m){if(m.el.isConnected&&!RM.matches)return true;try{m.off()}catch(e){}return false})}
  function band(view){
    var h=view&&view.querySelector('.hero-home');if(!h||view.querySelector('.e99-marquee'))return;
    var items=['Notas fiscais','Conferência','Plano do dia','Corredores','Equipe','Chat','Relatórios'];
    var one=items.map(function(t){return '<span class="e99-mq-item">'+t+'<i class="e99-mq-box"></i></span>'}).join('');
    var m=document.createElement('div');m.className='e99-marquee';m.setAttribute('aria-hidden','true');m.innerHTML='<div class="e99-mq-track">'+one+one+'</div>';
    h.parentNode.insertBefore(m,h.nextSibling);
  }
  function chrome(){
    if(!document.body)return;
    if(!document.getElementById('e99-progress')){var p=document.createElement('div');p.id='e99-progress';p.setAttribute('aria-hidden','true');p.innerHTML='<span></span>';document.body.appendChild(p);
      var raf=0,up=function(){raf=0;var H=document.documentElement.scrollHeight-innerHeight;var v=H>0?Math.min(1,Math.max(0,scrollY/H)):0;p.firstChild.style.transform='scaleX('+v.toFixed(4)+')'};
      addEventListener('scroll',function(){if(!raf)raf=requestAnimationFrame(up)},{passive:true});addEventListener('resize',function(){if(!raf)raf=requestAnimationFrame(up)},{passive:true})}
    if(!document.getElementById('e99-grain')){var g=document.createElement('div');g.id='e99-grain';g.setAttribute('aria-hidden','true');document.body.appendChild(g)}
  }
  function fx(){try{
    chrome();sweep();
    var card=document.querySelector('#auth-screen .auth-card');if(card)stage(card,'e99-stage-auth');
    var view=document.getElementById('view');var hh=view&&view.querySelector('.hero-home');
    if(hh){if(!view.querySelector('.e99-stage-home')){var w=document.createElement('div');w.className='e99-stage-wrap';hh.parentNode.insertBefore(w,hh);stage(w,'e99-stage-home')}band(view)}
    var cam=document.querySelectorAll('#view .camera-box');for(var i=0;i<cam.length;i++)if(!cam[i].querySelector('.e99-laser')){var l=document.createElement('span');l.className='e99-laser e99-laser-cam';l.setAttribute('aria-hidden','true');cam[i].appendChild(l)}
  }catch(e){}}
  if(RM.addEventListener)RM.addEventListener('change',function(){sweep()});
  if(typeof render==='function'){var r0=render;render=function(){var r=r0.apply(this,arguments);put();return r}}
  if(typeof renderAuth==='function'){var a0=renderAuth;renderAuth=function(){var r=a0.apply(this,arguments);put();return r}}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',put);else put();
  setTimeout(put,800);
})();
