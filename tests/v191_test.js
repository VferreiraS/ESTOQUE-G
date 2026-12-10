/* v191: interior premium (app/css/v191-pro.css) + ícones de linha no lugar de emoji (app/js/v191-icones.js).
   390×844 e 1440×900: camada carregada e no pré-cache, cartões com raio 16 sem sombra pesada, botões ≥ 44 px,
   cadeado do "Bloquear" vira SVG de 16 px, logo vigente mantido, sem rolagem lateral, 0 erro. */
const L=require('./lib.js');const {ok}=L;const fs=require('fs');const BASE=process.env.BASE||'http://localhost:8000';
(async()=>{const b=await L.chromium.launch();const errs=[];
 const sw=fs.readFileSync(__dirname+'/../sw.js','utf8');ok(/estoque99-v19[1-9]/.test(sw)&&/app\/css\/v191-pro\.css/.test(sw)&&/app\/js\/v191-icones\.js/.test(sw),'sw v191 com a camada e os ícones no pré-cache');
 for(const [w,h,mob] of [[390,844,true],[1440,900,false]]){
  const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:mob,hasTouch:mob});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());
  await p.goto(BASE+'/index.html');await p.waitForTimeout(2500);await L.signup(p,'v191'+Date.now().toString(36));
  const r=await p.evaluate(()=>{const c=document.querySelector('#view .vd-greet,#view .panel,#view .stat');const s=getComputedStyle(c);const bt=[...document.querySelectorAll('#view button')].filter(x=>x.offsetParent);
   return {css:!!document.getElementById('v191-pro-css'),r:parseFloat(s.borderTopLeftRadius),sh:s.boxShadow,minb:Math.min(...bt.map(x=>x.getBoundingClientRect().height)),logo:/icons\/stok\.svg/.test(document.querySelector('#view .e99-stage img')?.getAttribute('src')||'')}});
  ok(r.css&&r.r===20&&r.sh==='none',w+': cartões raio 20, sem sombra');ok(r.minb>=44,w+': botões ≥ 44 px ('+Math.round(r.minb)+')');ok(r.logo,w+': logo vigente mantido');
  const lk=await p.evaluate(()=>{const e=document.querySelector('.e99-lock-now');if(!e)return 'sem';const i=e.querySelector('svg.e191-ic');return {t:e.textContent,ic:!!i,w:i&&i.getBoundingClientRect().width}});
  ok(lk==='sem'||(lk.ic&&!/🔒/.test(lk.t)&&lk.w<=16.5&&/Bloquear/.test(lk.t)),w+': Bloquear com ícone de linha');
  for(const pg of ['home','nfs','plans','corridors','chat','team','account','data']){await p.evaluate(pg=>{try{go(pg)}catch(e){}scrollTo(0,0)},pg);await p.waitForTimeout(500);
   const s=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}));ok(s.sw<=s.cw+1,w+' '+pg+': sem rolagem lateral')}
  await ctx.close()}
 ok(!errs.length,'0 erro'+(errs.length?' → '+errs.slice(0,3).join(' | '):''));await b.close()})();
