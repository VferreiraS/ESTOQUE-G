/* v194: acessibilidade e acabamento (app/css/v194-acessibilidade.css).
   Foco de teclado com anel duplo em botões/links, scroll-margin sob o cabeçalho,
   select escuro explícito, prefers-contrast e forced-colors. Sem mudar identidade. */
const L=require('./lib.js');const {ok}=L;const fs=require('fs');const BASE=process.env.BASE||'http://localhost:8000';
(async()=>{const b=await L.chromium.launch();const errs=[];
 const sw=fs.readFileSync(__dirname+'/../sw.js','utf8');
 ok(/estoque99-v19[4-9]/.test(sw)&&/app\/css\/v194-acessibilidade\.css/.test(sw),'sw v194 com a camada no pré-cache');
 const css=fs.readFileSync(__dirname+'/../app/css/v194-acessibilidade.css','utf8');
 ok(/:focus-visible/.test(css)&&/scroll-margin-top/.test(css)&&/prefers-contrast/.test(css)&&/forced-colors/.test(css),'css com foco, scroll-margin, contraste e cores forçadas');
 for(const [w,h,mob] of [[390,844,true],[1440,900,false]]){
  const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:mob,hasTouch:mob});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());
  await p.goto(BASE+'/index.html');await p.waitForTimeout(2500);await L.signup(p,'v194'+Date.now().toString(36));
  const r=await p.evaluate(()=>{const h=document.querySelector('#view h1,#view h2');
   return {css:!!document.getElementById('v194-acessibilidade-css'),
    sm:h?getComputedStyle(h).scrollMarginTop:'sem',
    logo:/icons\/stok\.svg/.test(document.querySelector('#view .e99-stage img')?.getAttribute('src')||'')}});
  ok(r.css,w+': camada v194 carregada');
  ok(r.sm==='96px',w+': scroll-margin-top 96px ('+r.sm+')');
  ok(r.logo,w+': logo vigente mantido');
  const s=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}));
  ok(s.sw<=s.cw+1,w+': sem rolagem lateral');
  await ctx.close()}
 ok(!errs.length,'0 erro'+(errs.length?' → '+errs.slice(0,3).join(' | '):''));await b.close()})();
