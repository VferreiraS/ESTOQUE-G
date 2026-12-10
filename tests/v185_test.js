/* v185: visual da landing no app + link "Conheça o StoK" (menu, Mais e tela de entrar) para landing/ (fora do pré-cache).
   390×844: fontes Archivo/Inter da landing, tokens (#000, botão em pílula com degradê), sem rolagem lateral; efeitos sem bloquear toque. */
const L=require('./lib.js');const {ok}=L;const fs=require('fs');const BASE=process.env.BASE||'http://localhost:8000';
(async()=>{const b=await L.chromium.launch();const errs=[];
 const sw=fs.readFileSync(__dirname+'/../sw.js','utf8');ok(/estoque99-v19[1-9]/.test(sw)&&!/['"]\.?\/?landing\//.test(sw.split('self.addEventListener')[0]),'sw v191 e landing fora do pré-cache');
 const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());
 await p.goto(BASE+'/index.html');await p.waitForTimeout(2500);
 const a=await p.evaluate(()=>{const l=document.querySelector('#auth-screen .e99-landing-link');return l&&{href:l.getAttribute('href'),t:l.textContent,h:l.getBoundingClientRect().height,tg:l.target}});
 ok(a&&a.href==='landing/'&&/Conheça o StoK/.test(a.t)&&a.h>=44&&!a.tg,'tela de entrar: link Conheça o StoK (mesma aba, 44 px)');
 ok(await p.evaluate(()=>!!document.querySelector('#auth-screen .e99-stage img.e99-stage-poster')),'tela de entrar: palco do logo com pôster');
 ok(await p.evaluate(()=>{const i=document.querySelector('#auth-screen .e99-stage img');return /icons\/stok\.svg/.test(i.getAttribute('src'))&&!document.querySelector('.e99-stage canvas')}),'v190: palco mostra o logo do dono (sem 3D)');
 const r=await p.request.get(BASE+'/landing/');const body=await r.text();ok(r.ok()&&/href="\.\.\/"/.test(body)&&!/_blank/.test(body),'landing/ responde e "Abrir o StoK" volta para ../ na mesma aba');
 await L.signup(p,'lp'+Date.now().toString(36));
 const n=await p.evaluate(()=>{const l=document.querySelector('#nav .e99-landing-link');return l&&l.getAttribute('href')});ok(n==='landing/','menu: Conheça o StoK');
 await p.evaluate(()=>go('mobile-menu'));await p.waitForTimeout(500);ok(await p.evaluate(()=>!!document.querySelector('#view .mobile-options .e99-landing-link')),'Mais: Conheça o StoK');
 await p.evaluate(()=>go('home'));await p.waitForTimeout(800);
 const t=await p.evaluate(async()=>{await document.fonts.ready;const h=document.querySelector('#view .hero-home h1');const bt=document.querySelector('#view .hero-home .primary');const s=getComputedStyle(bt);
   return {hf:getComputedStyle(h).fontFamily,hw:getComputedStyle(h).fontWeight,bf:getComputedStyle(document.body).fontFamily,bg:getComputedStyle(document.body).backgroundColor,bi:s.backgroundImage,br:parseFloat(s.borderTopLeftRadius),bh:bt.getBoundingClientRect().height,
     fa:document.fonts.check('900 20px "StoK Archivo"'),fi:document.fonts.check('400 16px "StoK Inter"'),mq:!!document.querySelector('.e99-marquee'),pr:!!document.getElementById('e99-progress'),gr:getComputedStyle(document.getElementById('e99-grain')).pointerEvents}});
 ok(/StoK Archivo/.test(t.hf)&&+t.hw>=800&&/StoK Inter/.test(t.bf)&&t.fa&&t.fi,'fontes Archivo (títulos '+t.hw+') e Inter (texto) da landing');
 ok(t.bg==='rgb(0, 0, 0)'&&/gradient/.test(t.bi)&&t.br>=20&&t.bh>=44,'tokens: fundo #000, botão pílula com degradê, '+Math.round(t.bh)+' px');
 ok(t.mq&&t.pr&&t.gr==='none','faixa corrida, barra de progresso e grão (sem receber toque)');
 for(const pg of ['home','nfs','plans','corridors','chat','team','account','data','mobile-menu']){await p.evaluate(pg=>{try{go(pg)}catch(e){}scrollTo(0,0)},pg);await p.waitForTimeout(600);
  const w=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}));ok(w.sw<=w.cw+1,pg+': sem rolagem lateral em 390 px ('+w.sw+'/'+w.cw+')')}
 await p.evaluate(()=>go('home'));await p.waitForTimeout(400);
 const tap=await p.evaluate(()=>{const bt=document.querySelector('#view .hero-home .primary');const r=bt.getBoundingClientRect();const e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return bt===e||bt.contains(e)});ok(tap,'toque chega ao botão principal (efeitos não bloqueiam)');
 await p.click('#nav .e99-landing-link',{force:true}).catch(()=>{});await p.evaluate(()=>{const l=document.querySelector('.e99-landing-link');if(l&&!/landing/.test(location.pathname))l.click()});await p.waitForTimeout(1500);
 ok(/\/landing\/$/.test(new URL(p.url()).pathname),'clicar abre a landing na mesma aba');
 ok(!errs.length,'0 erro'+(errs.length?' → '+errs.slice(0,3).join(' | '):''));await b.close()})();
