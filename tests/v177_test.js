/* v177 (pedidos do dono): "Remova o delay do som de login" e "remova outras imagens que aparecem na animação de login".
   - Som: v118-som tenta tocar logo que os scripts carregam (antes: fim da barra ou 7 s); sting começa em ctx.currentTime (sem +0,03 s).
   - Abertura em 390×844: só o S vermelho no canvas (nenhum pixel em outra cor, nenhum <img>/<svg>/imagem de fundo dentro da abertura). */
const L=require('./lib.js');const {ok,until}=L;const fs=require('fs');const PORT=process.env.PORT||8000;
const URL0='http://localhost:'+PORT+'/index.html';
const som=fs.readFileSync(__dirname+'/../app/js/v118-som.js','utf8'),s92=fs.readFileSync(__dirname+'/../app/js/v92-som.js','utf8');
ok(!/setTimeout\(kick,7000\)/.test(som)&&/setTimeout\(kick,0\)/.test(som),'som de login: sem a espera de 7 s');
ok(/function sting\(ctx\)\{stings\+\+;var t0=ctx\.currentTime,/.test(s92),'sting começa em ctx.currentTime (sem +0,03 s)');
const PIX=()=>{const c=document.querySelector('#stok-intro canvas.si-canvas');if(!c||!c.width)return null;const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let red=0,other=0;
  for(let i=0;i<d.length;i+=16){const r=d[i],g=d[i+1],b=d[i+2],a=d[i+3];if(a<120||r+g+b<60)continue;if(r>g+60&&r>b+60)red++;else other++}return {red,other}};
(async()=>{const b=await L.chromium.launch();const errs=[];
 const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 await c.addInitScript(()=>{try{sessionStorage.removeItem('e99-intro');localStorage.setItem('e99-test-gate','1');localStorage.removeItem('e99-test-autointro')}catch(e){}});
 const P=await c.newPage();P.on('pageerror',e=>errs.push(e.message));await P.goto(URL0);
 ok(await until(P,()=>!!document.querySelector('#stok-intro canvas.si-canvas'),null,4000),'390×844: abertura aparece');
 let other=0,red=0;for(let k=0;k<30;k++){const m=await P.evaluate(PIX);if(m){other+=m.other;red=Math.max(red,m.red)}await P.waitForTimeout(80)}
 ok(other===0,'390×844: nenhuma imagem além do S no canvas (pixels de outra cor: '+other+')');
 ok(red>300,'390×844: S vermelho desenhado ('+red+')');
 ok(await P.evaluate(()=>{const d=document.getElementById('stok-intro');if(!d)return false;if(d.querySelector('img,svg,picture,video,canvas:not(.si-canvas)'))return false;const bad=[d,...d.querySelectorAll('*')].filter(e=>e.id!=='si-enter'&&/url\(/.test(getComputedStyle(e).backgroundImage));return bad.length===0}),'390×844: abertura sem <img>/<svg>/imagem de fundo');
 ok(await P.evaluate(()=>getComputedStyle(document.querySelector('.entry-splash')).display==='none'),'splash antigo continua oculto');
 const st=await P.evaluate(()=>window.__e99IntroStats);ok(st.done&&st.sPts>100&&st.font==='desenho','S do logo vigente (prateleira) ('+st.sPts+')');
 ok(await P.evaluate(()=>window.__e99LoginSounds===0),'sem toque: nada de som antes de "Entrar" (abertura segura o som)');
 await P.tap('#si-enter');await P.waitForTimeout(300);
 const n1=await P.evaluate(()=>window.__e99LoginSounds);ok(n1<=1,'som de login no máximo 1 vez por abertura ('+n1+')');
 ok(!errs.length,'sem erros de página'+(errs.length?': '+errs.join(' | '):''));
 await b.close()})();
