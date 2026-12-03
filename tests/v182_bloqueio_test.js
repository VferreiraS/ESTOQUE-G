/* v182: bloqueio do app no computador. Ctrl+L, inatividade (relógio adiantado), aba oculta > 30 s, app inert e sem texto,
   senha errada não abre e após 5 conta espera, senha certa abre, celular (390×844) não bloqueia. */
const L=require('./lib.js');const {ok,until}=L;
const ON=()=>{try{localStorage.setItem('e99-test-lock','1');localStorage.removeItem('e99-test-nolock')}catch(e){}};
(async()=>{const b=await L.chromium.launch();const errs=[];
 async function dev(opts){const c=await b.newContext(opts);await c.addInitScript(ON);const P=await c.newPage();P.on('pageerror',e=>errs.push(e.message));P.on('dialog',d=>d.accept());return P}
 const A=await dev({viewport:{width:1440,height:900}});
 await A.goto('http://localhost:8000/index.html');await A.waitForTimeout(2500);await L.signup(A,'trava'+Date.now().toString(36));
 ok(await A.evaluate(()=>!!authSession&&!e99Lock.isLocked()),'PC: entrou com senha e não bloqueou');
 ok(await A.evaluate(()=>!!document.getElementById('e99-lock-now')),'PC: botão "Bloquear" no topo');
 const shut=()=>A.evaluate(()=>{const l=document.querySelector('.layout');const t=document.body.innerText;return e99Lock.isLocked()&&l.inert&&l.getAttribute('aria-hidden')==='true'&&!/Visão geral|Minha conta/.test(t)&&/StoK bloqueado/.test(t)&&document.activeElement&&document.activeElement.id==='lk-pw'&&document.title==='StoK · bloqueado'});
 const open=async pw=>{await A.fill('#lk-pw',pw);await A.click('#e99-lock .lk-main');return until(A,()=>!e99Lock.isLocked(),null,15000)};
 await A.mouse.move(300,300);await A.keyboard.press('Control+l');await A.waitForTimeout(300);
 ok(await shut(),'Ctrl+L: bloqueado, app inert/aria-hidden, sem texto visível, foco na senha');
 await A.keyboard.press('Control+k');ok(await A.evaluate(()=>e99Lock.isLocked()),'Atalhos não passam enquanto bloqueado');
 ok(await open('1234')&&await A.evaluate(()=>!document.querySelector('.layout').inert&&document.querySelector('#view').innerText.length>10),'Senha certa abre e redesenha a tela');
 await A.evaluate(()=>{const o=Date.now;window.__o=o;Date.now=()=>o()+6*60000});await A.waitForTimeout(1500);
 ok(await shut(),'Inatividade (5 min, relógio adiantado): bloqueou');await A.evaluate(()=>{Date.now=window.__o});ok(await open('1234'),'Abre de novo');
 await A.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'hidden'});document.dispatchEvent(new Event('visibilitychange'));const o=Date.now;Date.now=()=>o()+31000;delete document.visibilityState;document.dispatchEvent(new Event('visibilitychange'));Date.now=o});
 await A.waitForTimeout(300);ok(await shut(),'Aba oculta por mais de 30 s: bloqueou');ok(await open('1234'),'Abre de novo');
 await A.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'hidden'});document.dispatchEvent(new Event('visibilitychange'));delete document.visibilityState;document.dispatchEvent(new Event('visibilitychange'))});
 ok(await A.evaluate(()=>!e99Lock.isLocked()),'Aba oculta por pouco tempo: não bloqueia');
 await A.evaluate(()=>go('account'));await A.waitForTimeout(400);ok(await A.evaluate(()=>!!document.querySelector('#e99-lock-panel #lk-min')),'Minha conta: "Bloqueio no computador"');
 await A.click('#e99-lock-now');await A.waitForTimeout(200);ok(await A.evaluate(()=>e99Lock.isLocked()),'Botão "Bloquear" bloqueia');
 for(let i=0;i<4;i++){await A.fill('#lk-pw','errada'+i);await A.click('#e99-lock .lk-main');await until(A,()=>!document.querySelector('#e99-lock .lk-main').disabled,null,15000)}
 ok(await A.evaluate(()=>e99Lock.isLocked()&&/Tentativa 4 de 5/.test(document.getElementById('lk-msg').textContent)),'Senha errada não abre');
 await A.fill('#lk-pw','errada5');await A.click('#e99-lock .lk-main');await A.waitForTimeout(2500);
 ok(await A.evaluate(()=>e99Lock.isLocked()&&document.getElementById('lk-pw').disabled&&/Aguarde \d+ s/.test(document.getElementById('lk-msg').textContent)),'5 erros: espera de 30 s com aviso');
 const M=await dev({viewport:{width:390,height:844}});await M.goto('http://localhost:8000/index.html');await M.waitForTimeout(2500);await L.signup(M,'travam'+Date.now().toString(36));
 await M.keyboard.press('Control+l');await M.evaluate(()=>{const o=Date.now;Date.now=()=>o()+20*60000});await M.waitForTimeout(1500);
 ok(await M.evaluate(()=>!!authSession&&!e99Lock.isLocked()&&!document.querySelector('#e99-lock')),'Celular 390×844: não bloqueia');
 ok(!errs.length,'Sem erros de página '+errs.join(' | '));await b.close();process.exit(0)})().catch(e=>{console.log('FAIL Error '+e.message);process.exit(1)});
