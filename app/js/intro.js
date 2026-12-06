(function(){
'use strict';
/* v140: abertura "Do caos à ordem". Quadradinhos soltos na cor do tema se arrumam numa grade (prateleira), a linha do
   scanner passa e a grade vira o S vermelho da marca feito de quadradinhos; depois "StoK", "Tudo no lugar." e
   "Estoque 99". Um canvas só (aria-hidden), requestAnimationFrame até ~2,1 s e para; o canvas sai com a abertura.
   Contrato: fundo #000; aberturas depois do login (replayEntrySplash/authEnter) não bloqueiam e somem sozinhas.
   v141 (pedido do dono: "não quero que o app abra enquanto não clicar no botão de entrar"): na abertura do app (a 1ª da
   sessão) a animação para no quadro final e a abertura fica na frente, sem prazo, até tocar em "Entrar" (destrava o áudio
   e toca o som de abertura uma vez). Enquanto isso o resto da página fica inerte e as janelas (showModal) esperam.
   v159: o S final é o logo novo escolhido pelo dono (opção 1, "Prateleira"), tirado do caminho S_PATH (não da fonte).
   Falha segura: erro ao montar a abertura = ela sai. Testes antigos (localhost) usam e99-test-autointro=1: some sozinha. */
var S_PATH='M22 14h56v12H22zM22 14h12v40H22zM22 42h56v12H22zM66 42h12v44H66zM22 74h56v12H22zM46 30h10v10H46zM56 32h8v8h-8zM30 60h10v12H30z';
var RED=[255,42,31],DUR=2.1,END=2800,END_R=950;
var active=null,removeTimer=0,anim=null,held=false,inerted=[],mo=null,waitDlg=[],nativeSM=null,keyH=null,watch=0;
function off(){return false}
/* v146 (decisão do dono): a abertura anima mesmo com "menos movimento" do aparelho (só a abertura; o resto do app continua respeitando). */
function reduced(){return false}
function endMs(){return reduced()?END_R:END}
var stats=window.__e99IntroStats={frames:0,n:0,sPts:0,font:'',done:false,finalRed:false};
function clear(){if(removeTimer)clearTimeout(removeTimer);removeTimer=0;if(anim){anim.stop();anim=null}unlock();
  if(active){var cv=active.querySelector('canvas');if(cv){cv.width=0;cv.height=0}if(active.parentNode)active.remove()}active=null;document.body&&document.body.classList.remove('stok-intro-active')}
function ease(t){return t<0?0:t>1?1:t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2}
function cl(t,a,b){return Math.min(1,Math.max(0,(t-a)/(b-a)))}
function headFont(){try{var f=getComputedStyle(document.body).getPropertyValue('--font-head').trim();if(f)return f}catch(x){}return "'Space Grotesk',system-ui,sans-serif"}
/* amostra o S numa grade: devolve os centros dos quadradinhos (até n) e o passo */
function sampleS(sz,n,fam){var o=document.createElement('canvas');o.width=o.height=sz;var g=o.getContext('2d');if(!g)return null;g.fillStyle='#fff';
  /* v159: o S é o logo novo (opção 1, "Prateleira": três prateleiras, duas colunas e caixas), desenhado pelo caminho, sem fonte */
  var useText=false;try{g.save();g.translate(sz*.5,sz*.5);var sc0=sz/76;g.scale(sc0,sc0);g.translate(-50,-50);g.fill(new Path2D(S_PATH));g.restore()}catch(x){return null}
  var d=g.getImageData(0,0,sz,sz).data;
  function pts(step){var r=[];for(var y=step/2;y<sz;y+=step)for(var x=step/2;x<sz;x+=step)if(d[((y|0)*sz+(x|0))*4+3]>128)r.push([x,y]);return r}
  var best=null,bestStep=0;for(var k=8;k<=48;k+=.5){var st=sz/k,p=pts(st);if(p.length<=n){best=p;bestStep=st}else break}
  if(!best||!best.length)return null;return {pts:best,step:bestStep,text:useText}}
function start(d,cv,box,red){var W=innerWidth,H=innerHeight,dpr=Math.min(2,window.devicePixelRatio||1);cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
  var x=cv.getContext('2d');if(!x)return null;
  /* v177 (pedido do dono: "remova outras imagens que aparecem na animação de login"): só o S da prateleira aparece.
     Sem quadradinhos soltos na cor do tema, sem grade e sem linha do scanner: os quadradinhos do próprio S acendem
     de cima para baixo, em vermelho, e o S fica com o brilho no quadro final. */
  var phone=W<700||!!(window.matchMedia&&matchMedia('(pointer: coarse)').matches),N=phone?240:360;
  var cx=box.left+box.width/2,cy=box.top+box.height/2,Sh=box.height,P=[];
  var step=8,sReady=false,stopped=false,raf=0,t0=performance.now(),fam=headFont();
  stats.frames=0;stats.n=0;stats.sPts=0;stats.done=false;stats.finalRed=false;
  function placeS(){if(sReady||stopped)return;sReady=true;var r=null;try{r=sampleS(Math.max(40,Math.round(Sh)),N,fam)}catch(x){}if(!r)return;
    var M=r.pts.length,ox=cx-Sh/2,oy=cy-Sh/2;step=r.step;stats.sPts=M;stats.n=M;stats.font=r.text?fam:'desenho';
    for(var i=0;i<M;i++)P.push({sx:ox+r.pts[i][0],sy:oy+r.pts[i][1],d:i/M})}
  placeS();
  function frame(t,final){x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);
    var glow=.10+.16*cl(t,1.2,2.05),bg=x.createRadialGradient(cx,cy,0,cx,cy,Math.max(W,H)*.6);bg.addColorStop(0,'rgba('+RED[0]+','+RED[1]+','+RED[2]+','+(glow*.45)+')');bg.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=bg;x.fillRect(0,0,W,H);
    var i,p,k,sz,full=step*.8;
    if(final){x.shadowColor='rgba(255,42,31,.8)';x.shadowBlur=Math.max(4,step*.7)*dpr}
    x.fillStyle='rgb('+RED[0]+','+RED[1]+','+RED[2]+')';
    for(i=0;i<P.length;i++){p=P[i];k=final?1:ease(cl(t,.1+p.d*1.1,.45+p.d*1.1));if(k<=0)continue;
      sz=full*(.55+.45*k);x.globalAlpha=k;x.fillRect(p.sx-sz/2,p.sy-sz/2,sz,sz)}
    x.shadowBlur=0;x.globalAlpha=1;stats.frames++}
  function loop(now){raf=0;if(stopped)return;if(!cv.isConnected){stop();return}var t=(now-t0)/1000;
    if(t>=DUR){if(!sReady)placeS();frame(DUR,true);stats.done=true;stats.finalRed=true;return}frame(t,false);raf=requestAnimationFrame(loop)}
  function stop(){stopped=true;if(raf)cancelAnimationFrame(raf);raf=0}
  if(red){frame(DUR,true);stats.done=true;stats.finalRed=true}else raf=requestAnimationFrame(loop);
  /* v141: termina já no quadro final (aba em segundo plano com a abertura esperando o toque) */
  function finish(){if(stats.done)return;if(!sReady)placeS();stop();try{frame(DUR,true)}catch(x){}stats.done=true;stats.finalRed=true}
  return {stop:stop,finish:finish,running:function(){return !!raf}}}
function testAuto(){try{return /^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&localStorage.getItem('e99-test-autointro')==='1'}catch(x){return false}}
function show(first){if(off()||!document.body)return;var gate=first===true&&!testAuto();if(document.hidden&&!gate)return;if(active&&active.parentNode)return;clear();
  var red=reduced(),d=document.createElement('div');d.id='stok-intro';d.setAttribute('aria-hidden','true');if(red)d.setAttribute('data-reduced-motion','true');
  d.innerHTML='<canvas class="si-canvas" aria-hidden="true"></canvas><div class="si-space"></div><div class="si-txt"><div class="si-cap">Cada caixa tem um lugar.</div><div class="si-word">StoK</div><div class="si-tag">Tudo no lugar.</div><div class="si-sub">ESTOQUE 99</div></div>';
  if(gate){try{d.style.cssText='position:fixed;inset:0;z-index:100002;background:#000';document.body.appendChild(d);active=d;addEnter(d)}catch(x){held=false;try{d.remove()}catch(y){}active=null;return}}
  else{active=d;document.body.appendChild(d);d.classList.add('si-ending')}
  document.body.classList.add('stok-intro-active');
  var sp=d.querySelector('.si-space'),Sh=Math.round(Math.max(120,Math.min(innerWidth*.62,innerHeight*.42,340)));sp.style.width=sp.style.height=Sh+'px';
  try{anim=start(d,d.querySelector('canvas'),sp.getBoundingClientRect(),red)}catch(x){anim=null}
  if(!gate)removeTimer=setTimeout(clear,endMs())}
/* v141: botão "Entrar" na abertura do app. A abertura fica até o toque; nada por baixo pode ser tocado nem focado. */
function addEnter(d){d.classList.add('si-gate');d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','StoK, Estoque 99. Toque em Entrar para abrir o app.');d.removeAttribute('aria-hidden');
  Array.prototype.forEach.call(d.children,function(c){c.setAttribute('aria-hidden','true')});
  var b=document.createElement('button');b.type='button';b.id='si-enter';b.className='si-enter';b.textContent='Entrar';
  b.style.cssText='position:absolute;left:50%;bottom:calc(36px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);min-height:52px;min-width:200px';d.appendChild(b);
  held=true;lock(d);var fired=false;
  function go(ev){if(ev){ev.preventDefault();ev.stopPropagation()}if(fired||!held)return;fired=true;window.__e99IntroTap=Date.now();
    try{if(typeof unlockSiteAudio==='function')unlockSiteAudio()}catch(x){}try{if(typeof playSiteSound==='function')playSiteSound('login')}catch(x){}
    unlock();d.classList.add('si-tapped');b.disabled=true;if(removeTimer)clearTimeout(removeTimer);removeTimer=setTimeout(clear,reduced()?0:220)}
  b.addEventListener('click',go);d.__e99Enter=go;
  var fo=function(){try{if(held&&b.isConnected&&document.activeElement!==b)b.focus({preventScroll:true})}catch(x){}};fo();setTimeout(fo,400);setTimeout(fo,2300);
  /* falha segura: botão sem tamanho (estilo não carregou, erro) = a abertura sai em vez de prender a pessoa */
  watch=setTimeout(function(){watch=0;try{if(!held||!d.isConnected)return;var r=b.getBoundingClientRect();if(!b.isConnected||r.width<10||r.height<10)clear()}catch(x){clear()}},3000)}
function lock(d){var B=document.body;
  function ine(el){if(el===d||el.nodeType!==1||el.hasAttribute('inert')||/^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(el.tagName))return;el.setAttribute('inert','');inerted.push(el)}
  Array.prototype.forEach.call(B.children,ine);
  try{mo=new MutationObserver(function(l){l.forEach(function(m){Array.prototype.forEach.call(m.addedNodes,function(n){if(n.parentNode===B)ine(n)})})});mo.observe(B,{childList:true})}catch(x){}
  /* janelas que o app abre por baixo (e-mail, senha, código...) esperam o toque em "Entrar" */
  try{var P=HTMLDialogElement.prototype;if(!nativeSM){nativeSM=P.showModal;P.showModal=function(){if(held){if(waitDlg.indexOf(this)<0)waitDlg.push(this);return}return nativeSM.apply(this,arguments)}}}catch(x){}
  keyH=function(ev){if(!held)return;try{d.classList.add('si-kbd')}catch(x){}if(ev.key==='Enter'||ev.key===' '||ev.key==='Spacebar'){var b=document.getElementById('si-enter');if(b&&document.activeElement!==b&&d.__e99Enter)d.__e99Enter(ev)}};
  document.addEventListener('keydown',keyH,true)}
function unlock(){if(watch){clearTimeout(watch);watch=0}if(!held&&!inerted.length&&!mo&&!keyH)return;held=false;
  if(mo){try{mo.disconnect()}catch(x){}mo=null}inerted.forEach(function(el){try{el.removeAttribute('inert')}catch(x){}});inerted=[];
  if(keyH){document.removeEventListener('keydown',keyH,true);keyH=null}
  var q=waitDlg;waitDlg=[];q.forEach(function(dl){try{if(dl.isConnected&&!dl.open)nativeSM.call(dl)}catch(x){}})}
/* Som sintético só em contexto já desbloqueado e quando o som do app está ligado. */
function tudum(ctx){var t=ctx.currentTime+.02,out=ctx.createGain();out.gain.value=.75;out.connect(ctx.destination);
  function thud(at,f0,f1,len,vol){var o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(f0,at);o.frequency.exponentialRampToValueAtTime(f1,at+len);g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(vol,at+.012);g.gain.exponentialRampToValueAtTime(.0001,at+len);o.connect(g);g.connect(out);o.start(at);o.stop(at+len+.05)}
  thud(t,78,42,.32,.18);thud(t+.3,64,30,.48,.2);var lp=ctx.createBiquadFilter();lp.type='lowpass';lp.Q.value=4;lp.frequency.setValueAtTime(260,t+.32);lp.frequency.exponentialRampToValueAtTime(1800,t+1.2);var cg=ctx.createGain();cg.gain.setValueAtTime(.0001,t+.32);cg.gain.exponentialRampToValueAtTime(.045,t+.8);cg.gain.exponentialRampToValueAtTime(.0001,t+1.25);lp.connect(cg);cg.connect(out);[110,164.81,220].forEach(function(f,i){var o=ctx.createOscillator();o.type='sine';o.frequency.setValueAtTime(f,t+.32);o.connect(lp);o.start(t+.32);o.stop(t+1.35)})}
function play(){try{if(document.hidden||typeof siteSoundEnabled!=='undefined'&&!siteSoundEnabled)return;if(navigator.userActivation&&!navigator.userActivation.hasBeenActive)return;var ctx=typeof unlockSiteAudio==='function'?unlockSiteAudio():null;if(!ctx)return;var go=function(){if(ctx.state==='running'){if(window.e99Sting)window.e99Sting(ctx);else tudum(ctx)}};if(ctx.state==='running')go();else ctx.resume().then(go).catch(function(){})}catch(x){}}
window.playStokIntro=function(withSound){show();if(withSound&&!off())play()};
window.e99IntroRunning=function(){return !!(anim&&anim.running())};
window.e99IntroHeld=function(){return held};
var en=typeof authEnter==='function'?authEnter:null;if(en)authEnter=function(){var r=en.apply(this,arguments);show();return r};
window.replayEntrySplash=function(){show()};
document.addEventListener('visibilitychange',function(){if(!document.hidden)return;if(held){if(anim)anim.finish()}else clear()});
try{if(!sessionStorage.getItem('e99-intro')){sessionStorage.setItem('e99-intro','1');show(true)}}catch(x){show(true)}
})();
