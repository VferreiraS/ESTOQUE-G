/* v193: avisos com o app fechado (Web Push).
   1) sw.js: handler 'push' mostra o aviso (só tipo/NF), 'notificationclick' abre a tela certa (vm, sem navegador).
   2) App: painel "Avisos no iPhone" em Minha conta; sem endereço do servidor nada quebra e nada é enviado.
   3) Inscrição simulada (PushManager e nuvem falsos): grava push/{uid} {subs,loja}; eventos NF nova, NF em divergência,
      atividade do plano e chat chamam o Worker com o token, sem conteúdo (só tipo e número da NF).
   4) iPhone fora da Tela de Início: botão desligado e explicação. */
const L=require('./lib.js');const {ok}=L;const fs=require('fs');const vm=require('vm');const BASE=process.env.BASE||'http://localhost:8000';
(async()=>{
 const root=__dirname+'/..';const sw=fs.readFileSync(root+'/sw.js','utf8'),idx=fs.readFileSync(root+'/index.html','utf8');
 ok(/'app\/js\/v193-push\.js'/.test(sw)&&/app\/js\/v193-push\.js\?v=\d+/.test(idx),'v193-push.js no index e no pré-cache');
 const cli=fs.readFileSync(root+'/app/js/v193-push.js','utf8');ok(/PUSH_URL=''/.test(cli)&&/VAPID_PUBLIC='B[A-Za-z0-9_-]{86}'/.test(cli),'app com chave pública e sem endereço (desligado)');
 const wk=fs.readFileSync(root+'/push-worker/worker.js','utf8');ok(/env\.VAPID_PRIVATE/.test(wk)&&!/VAPID_PRIVATE\s*=\s*['"]/.test(wk),'Worker lê a chave privada só do segredo');
 const rules=fs.readFileSync(root+'/firestore.rules','utf8');ok(/match \/push\/\{uid\}/.test(rules)&&/isValidPush/.test(rules),'regras com push/{uid}');

 /* 1) service worker em vm */
 const H={},shown=[],msgs=[],opened=[];let focused=0;
 const client={url:BASE+'/index.html',postMessage:m=>msgs.push(m),focus:()=>{focused++;return Promise.resolve()}};
 const self={addEventListener:(t,f)=>{H[t]=f},registration:{scope:BASE+'/',showNotification:(t,o)=>{shown.push({t,o});return Promise.resolve()}},
   clients:{matchAll:async()=>window_list.slice(),openWindow:async u=>{opened.push(u)}},skipWaiting:()=>{}};
 let window_list=[client];
 vm.runInNewContext(sw,{self,caches:{},fetch:()=>{},URL,console,Promise,Response:function(){},location:{origin:BASE}});
 ok(typeof H.push==='function'&&typeof H.notificationclick==='function','sw com handlers push e notificationclick');
 const ev=d=>{let w=null;return {data:{json:()=>d},waitUntil:p=>{w=p},get w(){return w}}};
 let e=ev({t:'StoK',b:'NF 12345 em divergência',p:'nfs',tag:'stok-div-12345'});H.push(e);await e.w;
 ok(shown.length===1&&shown[0].t==='StoK'&&shown[0].o.body==='NF 12345 em divergência'&&shown[0].o.data.page==='nfs'&&shown[0].o.tag==='stok-div-12345','push mostra o aviso com a página certa');
 e=ev({b:'x',p:'javascript:alert(1)',tag:'<b>'});H.push(e);await e.w;ok(shown[1].o.data.page==='home'&&shown[1].o.tag==='stok-aviso','push ignora página/tag estranha');
 e={data:{json:()=>{throw Error('x')}},waitUntil:p=>{e.w=p}};H.push(e);await e.w;ok(shown[2].o.body==='Novidade no StoK','push sem dados legíveis mostra aviso genérico');
 let closed=0;e={notification:{close:()=>closed++,data:{page:'chat'}},waitUntil:p=>{e.w=p}};H.notificationclick(e);await e.w;
 ok(closed===1&&msgs.some(m=>m.type==='open-page'&&m.page==='chat')&&focused===1,'toque no aviso abre o chat no app aberto');
 window_list=[];e={notification:{close:()=>{},data:{page:'plans'}},waitUntil:p=>{e.w=p}};H.notificationclick(e);await e.w;
 ok(opened[0]==='./#abrir=plans','toque com o app fechado abre #abrir=plans');

 /* 2) e 3) app */
 const b=await L.chromium.launch();const errs=[];
 const ctx=await b.newContext({viewport:{width:1280,height:900}});const p=await ctx.newPage();p.on('pageerror',x=>errs.push(x.message));p.on('dialog',d=>d.accept());
 const sent=[];await p.route('https://push.test/**',async r=>{sent.push({h:r.request().headers().authorization,b:JSON.parse(r.request().postData()||'{}')});await r.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify({ok:true,enviados:1})})});
 await p.goto(BASE+'/index.html');await p.waitForTimeout(2500);await L.signup(p,'v193'+Date.now().toString(36));
 await p.evaluate(()=>go('account'));await p.waitForTimeout(800);
 const pan=await p.evaluate(()=>{const e=document.getElementById('push-panel');return e&&{h:e.querySelector('h2').textContent,on:!!document.getElementById('push-on'),t:!!document.getElementById('push-test'),nourl:!!document.getElementById('push-nourl')}});
 ok(pan&&pan.h==='Avisos no iPhone'&&pan.on&&pan.t&&pan.nourl,'Minha conta tem "Avisos no iPhone" com Ligar e Testar');
 const no=await p.evaluate(async()=>{document.dispatchEvent(new Event('pointerdown'));state.nfs.push({id:'zz1',number:'555',supplier:'X',date:iso(),status:'Pendente',owner:'',notes:'',volumes:1});await save();return {u:e99Push.url(),r:await e99Push.enviar('nf',['U2'],'555')}});
 await p.waitForTimeout(500);ok(no.u===''&&no.r.why==='sem-url'&&sent.length===0,'sem endereço do servidor: nada enviado, nada quebra');

 /* simulação: PushManager, permissão e nuvem falsos */
 await ctx.grantPermissions(['notifications'],{origin:BASE});
 await p.evaluate(()=>{window.__db={};const fakeSub={endpoint:'https://push.example.com/abc',toJSON(){return {endpoint:this.endpoint,keys:{p256dh:'B'+'A'.repeat(86),auth:'Q'.repeat(22)}}},unsubscribe:async()=>true};
   let has=null;PushManager.prototype.permissionState=async()=>'granted';PushManager.prototype.getSubscription=async function(){return has};PushManager.prototype.subscribe=async function(o){window.__key=o.applicationServerKey&&o.applicationServerKey.length;has=fakeSub;return fakeSub};
   const doc=id=>({get:async()=>({data:()=>window.__db[id]}),set:async d=>{window.__db[id]=JSON.parse(JSON.stringify(d))}});
   window.e99Cloud.load=async()=>({auth:{currentUser:{uid:'U1',isAnonymous:false,getIdToken:async()=>'TOKEN-U1'}},db:{collection:c=>({doc:id=>doc(c+'/'+id)})}});
   window.e99Cloud.sid=async()=>'0123456789abcdef0123456789abcdef';
   window.e99CloudMembers=()=>[{uid:'U1',nome:'Eu',login:'eu'},{uid:'U2',nome:'Ana',login:'ana'},{uid:'U3',nome:'Bia',login:'bia'}]});
 await p.click('#push-on');await p.waitForTimeout(800);
 const sub=await p.evaluate(async()=>({L:await e99Push.ligado(),P:Notification.permission,d:window.__db['push/U1'],k:window.__key,on:document.getElementById('push-on')&&document.getElementById('push-on').textContent}));
 ok(sub.d&&sub.d.loja==='0123456789abcdef0123456789abcdef'&&sub.d.subs.length===1&&sub.d.subs[0].e==='https://push.example.com/abc'&&sub.k===65,'Ligar avisos grava push/U1 com a inscrição e a chave pública');
 ok(/ligados/.test(sub.on||''),'botão mostra "Avisos ligados" '+JSON.stringify([sub.on,sub.L,sub.P]));
 await p.evaluate(()=>{window.E99_PUSH_URL='https://push.test'});
 await p.evaluate(async()=>{render();document.dispatchEvent(new Event('pointerdown'));state.nfs.push({id:'zz2',number:'777',supplier:'Fornecedor Secreto',date:iso(),status:'Pendente',owner:'',notes:'',volumes:2});await save()});await p.waitForTimeout(800);
 let s=sent.find(x=>x.b.tipo==='nf');ok(s&&s.b.nf==='777'&&s.h==='Bearer TOKEN-U1'&&JSON.stringify(s.b.para.sort())==='["U2","U3"]'&&!/Secreto/.test(JSON.stringify(s.b)),'NF nova: avisa a equipe (menos eu), só com o número');
 await p.evaluate(async()=>{render();document.dispatchEvent(new Event('pointerdown'));const n=state.nfs.find(x=>x.id==='zz2');n.status='Em divergência';n.notes='falta caixa de Fulano';await save()});await p.waitForTimeout(800);
 s=sent.find(x=>x.b.tipo==='div');ok(s&&s.b.nf==='777'&&!/Fulano|falta/.test(JSON.stringify(s.b)),'NF em divergência: aviso sem a descrição');
 await p.evaluate(async()=>{render();document.dispatchEvent(new Event('pointerdown'));state.team.push({id:'ana',name:'Ana',role:'x'});state.plans=(state.plans||[]).concat([{id:'pz',title:'Plano',date:iso(),activities:[{id:'az',title:'Repor arroz',owner:'Ana',notes:'',photos:[]}]}]);await save()});await p.waitForTimeout(800);
 s=sent.find(x=>x.b.tipo==='plano');ok(s&&JSON.stringify(s.b.para)==='["U2"]'&&!/arroz/.test(JSON.stringify(s.b)),'atividade do plano: avisa só a Ana');
 const n0=sent.length;await p.evaluate(async()=>{render();await save()});await p.waitForTimeout(600);ok(sent.length===n0,'salvar sem mudança não avisa');
 await p.evaluate(()=>e99Push.chat(['U3']));await p.waitForTimeout(600);s=sent.find(x=>x.b.tipo==='chat');ok(s&&JSON.stringify(s.b.para)==='["U3"]','chat privado: avisa o destinatário');
 const t=await p.evaluate(()=>e99Push.enviar('teste',[]));s=sent.find(x=>x.b.tipo==='teste');ok(t.ok&&s,'Testar aviso chama o servidor');
 await p.evaluate(()=>{window.E99_PUSH_URL='';e99Push.tapDesligar()});await p.waitForTimeout(600);ok(await p.evaluate(()=>window.__db['push/U1'].subs.length===0),'Desligar tira a inscrição');
 await ctx.close();

 /* 4) iPhone no Safari (fora da Tela de Início) */
 const ic=await b.newContext({...L.devices?{}:{},viewport:{width:390,height:844},isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1'});
 const q=await ic.newPage();q.on('pageerror',x=>errs.push(x.message));q.on('dialog',d=>d.accept());await q.goto(BASE+'/index.html');await q.waitForTimeout(2500);await L.signup(q,'v193i'+Date.now().toString(36));
 await q.evaluate(()=>go('account'));await q.waitForTimeout(800);
 const ip=await q.evaluate(()=>({why:(document.getElementById('push-why')||{}).textContent||'',dis:document.getElementById('push-on').disabled}));
 ok(ip.dis&&/Tela de Início/.test(ip.why),'iPhone no Safari: explica que precisa do app da Tela de Início');
 ok(!errs.length,'0 erro'+(errs.length?' → '+errs.slice(0,3).join(' | '):''));await b.close()})();
