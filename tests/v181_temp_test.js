/* v181: mensagens temporárias — somem 48 h depois de lidas por todos. Emulador + relógio falso (Date.now sobrescrito para 49 h atrás
   ao enviar/ler; depois volta ao normal = 49 h se passaram). Também as regras: qualquer membro troca por 'X48' só mensagem com mais de 48 h. */
const L=require('./lib.js');const {ok,until}=L;
const URL0='http://localhost:8000/index.html';const PROJ='gen-lang-client-0167474823';
const FSU='http://127.0.0.1:8080/v1/projects/'+PROJ+'/databases/(default)/documents';
const SHOTS=process.env.SHOTS||'';
const STRICT=()=>{try{localStorage.setItem('e99-test-chatlist','1');localStorage.removeItem('e99-test-chatgeral');localStorage.setItem('e99-test-strict','1');localStorage.removeItem('e99-test-signup');localStorage.setItem('e99-test-strong','1')}catch(e){}};
async function admin(path,body){const r=await fetch(FSU+path,{method:body?'PATCH':'GET',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});return r.json()}

/* ---------- regras (REST no emulador) ---------- */
const AU='http://127.0.0.1:9099',DB='projects/'+PROJ+'/databases/(default)/documents';
const H=t=>({'Content-Type':'application/json',Authorization:'Bearer '+(t||'owner')});
async function j(u,o){const r=await fetch(u,o);return r.status}
async function user(email){const r=await (await fetch(AU+'/identitytoolkit.googleapis.com/v1/accounts:signUp?key=x',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:'senha-123456',returnSecureToken:true})})).json();return {uid:r.localId,tok:r.idToken}}
const V=v=>typeof v==='number'?{integerValue:String(v)}:typeof v==='boolean'?{booleanValue:v}:{stringValue:String(v)};
const F=o=>{const f={};for(const k in o)f[k]=V(o[k]);return f};
const set=(path,data,tok)=>j('http://127.0.0.1:8080/v1/'+DB+':commit',{method:'POST',headers:H(tok),body:JSON.stringify({writes:[{update:{name:DB+'/'+path,fields:F(data)},updateTransforms:[{fieldPath:'st',setToServerValue:'REQUEST_TIME'}]}]})});
async function rules(){const T=Date.now(),loja=('b'+T.toString(16)+'0'.repeat(32)).slice(0,32),L='lojas/'+loja,prova='p'.repeat(20);
 const g=await user('tg.'+T+'@teste.com'),e=await user('te.'+T+'@teste.com'),a=await user('ta.'+T+'@teste.com'),x=await user('tx.'+T+'@teste.com');
 await admin('/verificados/'+g.uid,{fields:{tipo:{stringValue:'s'}}});await j('http://127.0.0.1:8080/v1/'+DB+':commit',{method:'POST',headers:H(g.tok),body:JSON.stringify({writes:[{update:{name:DB+'/'+L+'/acesso/_raiz',fields:F({prova})}}]})});
 for(const u of [g,e,a])await j('http://127.0.0.1:8080/v1/'+DB+':commit',{method:'POST',headers:H(u.tok),body:JSON.stringify({writes:[{update:{name:DB+'/'+L+'/acesso/'+u.uid,fields:F({prova})}}]})});
 const M=(u,c,at,d)=>({c,at,by:u.uid,cuid:u.uid,del:false,v:1,d});const old=Date.now()-49*3600e3,now=Date.now();
 ok(await set(L+'/dados/msgs_dv1~m1',M(e,'msgs',old,'E2E:1:abc'),e.tok)===200&&await set(L+'/dados/msgs_dv1~m2',M(e,'msgs',now,'E2E:1:abc'),e.tok)===200&&await set(L+'/dados/eq_m~q1',M(e,'eq',old,'E99:abc'),e.tok)===200,'Regras: mensagens de teste criadas');
 const X=(u,cuid)=>({c:'msgs',at:Date.now(),by:u.uid,cuid,del:false,v:1,d:'X48'});
 ok(await set(L+'/dados/msgs_dv1~m1',X(a,e.uid),a.tok)===200,'Regras v181: outro membro troca por X48 a mensagem com mais de 48 h');
 ok(await set(L+'/dados/msgs_dv1~m2',X(a,e.uid),a.tok)===403,'Regras v181: mensagem recente não pode');
 ok(await set(L+'/dados/msgs_dv1~m2',Object.assign(X(a,e.uid),{d:'E2E:1:troca'}),a.tok)===403,'Regras v181: outro membro não troca o conteúdo');
 ok(await set(L+'/dados/eq_m~q1',Object.assign(X(a,e.uid),{c:'eq'}),a.tok)===200,'Regras v181: equipe (eq) vencida também');
 ok(await set(L+'/dados/eq_m~q1',Object.assign(X(x,e.uid),{c:'eq'}),x.tok)===403,'Regras v181: sem acesso à loja não pode');
 ok(await j('http://127.0.0.1:8080/v1/'+DB+'/'+L+'/dados/msgs_dv1~m1',{method:'DELETE',headers:H(a.tok)})===403,'Regras: ninguém apaga o documento');}

(async()=>{await rules();const b=await L.chromium.launch();const errs=[];
 async function dev(nome,opts){const c=await b.newContext(opts);await c.addInitScript(STRICT);const P=await c.newPage();
  P.on('pageerror',e=>errs.push(nome+' '+e.message));P.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::ERR|ERR_CONNECTION|ERR_FAILED|EventSource|firestore|Firebase|identitytoolkit|WebChannel|permission/i.test(m.text()))errs.push(nome+' console: '+m.text())});P.on('dialog',d=>d.accept());return {c,P}}
 const G=await dev('PC',{viewport:{width:1440,height:900}});const A=G.P;
 await A.goto(URL0);await until(A,()=>!!window.__e99Boot,null,8000);await A.waitForTimeout(500);await A.click('#auth-owner');await A.waitForTimeout(300);
 await A.fill('#auth-screen input[name=store]','Lojas G');await A.fill('#auth-screen input[name=email]',L.mail('vferreiras'));await A.fill('#auth-screen input[name=login]','vferreiras');await A.fill('#auth-screen input[name=password]','abc12345');await A.fill('#auth-screen input[name=confirmation]','abc12345');await L.terms(A,'#auth-form');
 await A.click('#auth-form button[type=submit]');await A.waitForTimeout(2500);await A.fill('#recovery-last4',(await A.textContent('.recovery-code')).replace(/[^A-Z0-9]/gi,'').slice(-4));await A.click('#recovery-enter');await A.waitForTimeout(2000);await A.addStyleTag({content:'#alert-popup{display:none!important}'});
 ok(await until(A,()=>!!(e99Cloud.user()&&e99Cloud.user().email),null,40000),'PC: gestor com nuvem');
 const guid=await A.evaluate(()=>e99Cloud.user().uid);await admin('/verificados/'+guid,{fields:{tipo:{stringValue:'s'}}});
 await A.evaluate(()=>go('chat'));await A.waitForTimeout(500);ok(await A.evaluate(()=>!!document.querySelector('.cv-list .cv-item')),'PC: Chat abre a lista de conversas');await A.evaluate(()=>e99Cv.open('geral'));await A.waitForTimeout(500);await A.fill('#view form[onsubmit="chatCreate(event)"] input[name=name]','Vitor');await A.click('text=Criar equipe e gerar código');
 ok(await until(A,()=>!!e99Loja.ctx()&&e99Cv.state().started&&!!e99Cv.state().pk,null,40000),'PC: conversas ligadas à nuvem com chave pública');
 async function mk(nome,papel){await A.evaluate(()=>go('admin'));await A.waitForTimeout(400);await A.evaluate(()=>e99OpenAccCreate());await A.waitForTimeout(500);
  await A.fill('#aux-box input[name=name]',nome);await A.fill('#aux-box input[name=login]',nome.toLowerCase()+'.x');await A.selectOption('#aux-box select[name=papel]',papel);
  await A.evaluate(()=>{window.__inv='';navigator.share=t=>{window.__inv=t.text;return Promise.resolve()}});await A.click('#aux-box button.primary');await A.waitForTimeout(2500);
  const lk=((await A.evaluate(()=>window.__inv||'')).match(/(http\S+#auxiliar=[A-Za-z0-9_-]+\.[0-9A-Z]{10})/)||[])[1];ok(!!lk,'PC: link de '+nome);
  const X=await dev(nome,L.devices['iPhone 13']);const Q=X.P;await Q.goto('about:blank');await Q.goto(L.inviteUrl(lk));await Q.waitForSelector('#aux-form input[name=password]',{timeout:20000}).catch(()=>{});
  await Q.fill('#aux-form input[name=email]',L.mail(nome.toLowerCase()));await Q.fill('#aux-form input[name=password]','senha1234x');await Q.fill('#aux-form input[name=confirmation]','senha1234x');await L.terms(Q,'#aux-form');await Q.click('#aux-form button[type=submit]');await Q.waitForTimeout(3000);
  await Q.fill('#recovery-last4',(await Q.textContent('.recovery-code')).replace(/[^A-Z0-9]/gi,'').slice(-4));await Q.click('#recovery-enter');await Q.waitForTimeout(2500);await Q.addStyleTag({content:'#alert-popup{display:none!important}'});
  await Q.evaluate(async n=>{state.perfil={name:n,cargo:'',bio:'',photo:'',at:Date.now()};await save()},nome);
  ok(await until(Q,()=>!!window.e99Cv&&e99Cv.state().started&&!!e99Cv.state().pk,null,60000),nome+': conversas ligadas');return Q}
 const B=await mk('Bia','estoque');const C=await mk('Caio','auxiliar');
 const uid=async P=>P.evaluate(()=>e99Loja.ctx().uid);const ug=await uid(A),ub=await uid(B),uc=await uid(C);
 const hasPk=(P,u)=>until(P,u=>{const S=e99Social.S();const r=S['perfis_'+u];return !!(r&&r.x&&r.x.pk)},u,40000);
 ok(await hasPk(A,ub)&&await hasPk(A,uc)&&await hasPk(B,ug)&&await hasPk(C,ug),'Chaves públicas publicadas nos perfis');

 const back=async(P,h)=>P.evaluate(h=>{if(!window.__rn)window.__rn=Date.now;const o=window.__rn;Date.now=h?()=>o()-h*3600e3:o},h);
 const lj=await A.evaluate(()=>e99Loja.status().loja);
 const doc=async id=>{const r=await admin('/lojas/'+lj+'/dados/'+id);return r&&r.fields?r.fields:null};
 const send=async(t)=>{await A.fill('.cv-compose textarea',t);await A.click('.cv-compose button.primary');ok(await until(A,t=>e99Cv.msgs().some(m=>m.t===t&&!m.st),t,15000),'PC: enviada "'+t+'"')};
 const idOf=(P,t,cv)=>P.evaluate(([t,cv])=>(e99Cv.msgs(cv).find(m=>m.t===t)||{}).id||'',[t,cv]);
 /* 1) privada lida há mais de 48 h: some */
 await back(A,49);await back(B,49);
 await B.evaluate(()=>{go('chat');e99Cv.list()});await A.evaluate(u=>e99Cv.dmTo(u),ub);await A.waitForTimeout(600);
 await send('velha lida');const dm=await A.evaluate(()=>e99Cv.state().sub);const idV=await idOf(A,'velha lida',dm);
 await until(B,()=>e99Cv.state().convs.some(c=>/velha lida/.test(c.last||'')),null,20000);await B.evaluate(cv=>e99Cv.open(cv),dm);
 ok(await until(A,()=>!!document.querySelector('.cv-b.mine [data-tk=lido]'),null,20000),'PC: "velha lida" lida pela Bia (49 h atrás)');
 await B.evaluate(()=>e99Cv.list());await A.evaluate(()=>window.e99CvSweep());await B.evaluate(()=>window.e99CvSweep());
 /* 2) não lida (Bia fora da conversa) */
 await send('nao lida');const idN=await idOf(A,'nao lida',dm);await A.waitForTimeout(2500);
 await back(A,0);await back(B,0);
 ok(await A.evaluate(()=>e99Cv.state().started),'relógio voltou ao normal (passaram 49 h)');
 await A.evaluate(()=>window.e99CvSweep());
 ok(await until(A,t=>!e99Cv.msgs().some(m=>m.t===t),'velha lida',15000),'PC: "velha lida" sumiu da conversa');
 ok(await until(A,()=>![...document.querySelectorAll('.cv-b .cv-t')].some(e=>/velha lida/.test(e.textContent)),null,10000),'PC: "velha lida" sumiu da tela');
 ok(await until(A,id=>JSON.parse(localStorage.getItem('lojasg.estoque99.cv-gone')||'[]').some(k=>k.endsWith('~'+id)),idV,5000),'PC: marcada como vencida no aparelho');
 const dv=await doc('msgs_'+dm+'~'+idV);ok(!!dv&&dv.d.stringValue==='X48','Nuvem: conteúdo da vencida apagado (X48) '+JSON.stringify(dv&&dv.d));
 ok(await until(B,t=>!e99Cv.msgs(e99Cv.state().convs.find(c=>c.g===false)&&e99Cv.state().convs.find(c=>c.g===false).cv).some(m=>m.t===t),'velha lida',20000),'iPhone Bia: "velha lida" sumiu também');
 ok(await A.evaluate(t=>e99Cv.msgs().some(m=>m.t===t),'nao lida'),'PC: "nao lida" continua (não lida fica)');
 const dn=await doc('msgs_'+dm+'~'+idN);ok(!!dn&&dn.d.stringValue!=='X48','Nuvem: "nao lida" continua');
 /* 3) lida há menos de 48 h: fica, com relógio */
 await send('recente');await B.evaluate(cv=>e99Cv.open(cv),dm);
 ok(await until(A,()=>{const l=[...document.querySelectorAll('.cv-b.mine')].pop();return !!l&&!!l.querySelector('[data-tk=lido]')},null,20000),'PC: "recente" lida');
 await A.evaluate(()=>window.e99CvSweep());
 ok(await until(A,()=>!!document.querySelector('.cv-b.mine .e99-tl'),null,15000),'PC: relógio com o tempo restante no balão lido');
 ok(await A.evaluate(()=>{const e=document.querySelector('.cv-b.mine .e99-tl');return /Some em 4[78] h/.test(e.title)}),'PC: relógio diz ~48 h');
 ok(await A.evaluate(t=>e99Cv.msgs().some(m=>m.t===t),'recente'),'PC: "recente" (lida há < 48 h) continua');
 ok(await A.evaluate(()=>/Mensagens somem 48 h depois de lidas/.test(document.querySelector('.cv-wrap .e99-temp-note').textContent)),'PC: aviso no topo da conversa');
 /* 4) grupo com um membro sem ler: fica */
 await back(A,49);await back(B,49);
 const gid=await A.evaluate(async(a)=>{const id=await e99Cv.newGroup('Temp',a);e99Cv.open(id);return id},[ub,uc]);await A.waitForTimeout(800);
 await send('grupo meio lido');await until(B,g=>e99Cv.msgs(g).some(m=>m.t==='grupo meio lido'),gid,20000);await B.evaluate(g=>e99Cv.open(g),gid);await B.waitForTimeout(2500);
 await A.evaluate(()=>window.e99CvSweep());await A.waitForTimeout(500);await back(A,0);await back(B,0);await A.evaluate(()=>window.e99CvSweep());await A.waitForTimeout(2500);
 ok(await A.evaluate(g=>e99Cv.msgs(g).some(m=>m.t==='grupo meio lido'),gid),'Grupo: lida por 1 de 2 há 49 h continua (Caio não leu)');
 /* 5) chat da equipe (eq) + mensagem fixada */
 await back(A,49);await A.evaluate(()=>{go('chat');e99Cv.open('geral')});await A.waitForTimeout(800);
 ok(await A.evaluate(()=>window.chatSend('equipe velha')),'Equipe: enviada (49 h atrás)');ok(await A.evaluate(()=>window.chatSend('equipe meia')),'Equipe: 2ª enviada');
 await A.waitForTimeout(1500);const ids=await A.evaluate(()=>{const o={};document.querySelectorAll('#chat-list .chat-msg[data-id]').forEach(m=>{if(/equipe velha/.test(m.textContent))o.v=m.getAttribute('data-id');if(/equipe meia/.test(m.textContent))o.m=m.getAttribute('data-id')});return o});
 ok(!!ids.v&&!!ids.m,'Equipe: mensagens na tela');
 const ms=await A.evaluate(()=>(Date.now()+60000).toString(36));
 const atM=await A.evaluate(id=>[...document.querySelectorAll('#chat-list .chat-msg')].find(x=>x.getAttribute('data-id')===id).getAttribute('data-at'),ids.m);
 await admin('/lojas/'+lj+'/lidos/'+ub,{fields:{nome:{stringValue:'Bia'},at:{stringValue:atM+'|'+ms}}});
 /* o Caio leu até a "velha" (não a "meia") */
 const atVv=await A.evaluate(id=>{const m=[...document.querySelectorAll('#chat-list .chat-msg')].find(x=>x.getAttribute('data-id')===id);return m.getAttribute('data-at')},ids.v);
 await admin('/lojas/'+lj+'/lidos/'+uc,{fields:{nome:{stringValue:'Caio'},at:{stringValue:atVv+'|'+ms}}});
 await admin('/lojas/'+lj+'/fixada/atual',{fields:{msg:{stringValue:ids.v},t:{stringValue:'equipe velha'},from:{stringValue:'Vitor'},por:{stringValue:'Vitor'},at:{integerValue:String(Date.now())}}});
 ok(await until(A,u=>!!(window.e99Lidos&&e99Lidos()[u]),uc,15000)&&await until(A,()=>e99PinnedId()!=='',null,15000),'Equipe: lidos e fixada chegaram');
 await A.evaluate(()=>window.e99ChatSweepNow());await back(A,0);await A.evaluate(()=>window.e99ChatSweepNow());
 const gv=await until(A,id=>!document.querySelector('#chat-list .chat-msg[data-id="'+id+'"]'),ids.v,15000);ok(gv,'Equipe: "equipe velha" sumiu da tela');if(!gv)console.log('FAIL dbg '+JSON.stringify(await A.evaluate(()=>e99ChatTempDbg())).slice(0,1500));
 ok(await A.evaluate(id=>!!document.querySelector('#chat-list .chat-msg[data-id="'+id+'"]'),ids.m),'Equipe: "equipe meia" (Caio não leu) continua');
 ok(await A.evaluate(async id=>{const db=await new Promise(r=>{const q=indexedDB.open('estoque99-chat',1);q.onsuccess=()=>r(q.result)});const l=await new Promise(r=>{const g=db.transaction('msgs').objectStore('msgs').getAll();g.onsuccess=()=>r(g.result)});db.close();return !l.some(x=>x.id===id)},ids.v),'Equipe: apagada do aparelho (IndexedDB)');
 ok(await until(A,()=>true,null,100)&&await (async()=>{for(let i=0;i<40;i++){const f=await doc('eq_m~'+ids.v);if(f&&f.del&&f.del.booleanValue===true&&f.d.stringValue==='')return true;await new Promise(r=>setTimeout(r,500))}return false})(),'Nuvem: documento da equipe vencida apagado (del)');
 ok(await (async()=>{for(let i=0;i<30;i++){const r=await admin('/lojas/'+lj+'/fixada/atual');if(!r.fields)return true;await new Promise(r=>setTimeout(r,500))}return false})(),'Fixada vencida saiu do topo (nuvem)');
 ok(await A.evaluate(()=>!!document.querySelector('.chat-wrap .e99-temp-note,#view .e99-temp-note')),'Equipe: aviso "Mensagens somem 48 h depois de lidas." no topo');
 ok(!errs.length,'sem erro de página/console'+(errs.length?': '+errs.slice(0,4).join(' | '):''));
 await b.close()})().catch(e=>{console.log('FAIL erro: '+e.message);process.exit(1)});
