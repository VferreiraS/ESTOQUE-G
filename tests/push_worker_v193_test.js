// node tests/push_worker_v193_test.js — Worker de Web Push v193 (push-worker/worker.js): token do Firebase, leitura push/{uid}, envio.
const path=require('path');const {pathToFileURL}=require('url');const S=crypto.subtle,te=new TextEncoder();
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{const W=await import(pathToFileURL(path.join(__dirname,'../push-worker/worker.js')).href);const {b64u}=W;
 const rk=await S.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
 const jwk=await S.exportKey('jwk',rk.publicKey);const KEYS=[{kid:'k1',n:jwk.n,e:jwk.e}];
 const now=Math.floor(Date.now()/1000);
 async function tok(c,kid='k1'){const h=b64u.enc(te.encode(JSON.stringify({alg:'RS256',kid}))),b=b64u.enc(te.encode(JSON.stringify(c)));return h+'.'+b+'.'+b64u.enc(await S.sign('RSASSA-PKCS1-v1_5',rk.privateKey,te.encode(h+'.'+b)))}
 const good={aud:W.PROJECT,iss:'https://securetoken.google.com/'+W.PROJECT,sub:'U1',iat:now-10,exp:now+3000};
 const gk=async()=>KEYS;
 ok((await W.verificarToken(await tok(good),now,gk)).uid==='U1','token válido aceito');
 ok(!(await W.verificarToken(await tok({...good,aud:'outro'}),now,gk)),'token de outro projeto recusado');
 ok(!(await W.verificarToken(await tok({...good,exp:now-1}),now,gk)),'token vencido recusado');
 const t2=(await tok(good)).split('.');t2[1]=b64u.enc(te.encode(JSON.stringify({...good,sub:'U9'})));ok(!(await W.verificarToken(t2.join('.'),now,gk)),'token adulterado recusado');
 ok(W.texto('div','12345').b==='NF 12345 em divergência'&&W.texto('nf','<x>').b==='Nova nota fiscal'&&!W.texto('outro'),'textos fixos, só número da NF');
 // fluxo /send com fetch falso
 const vk=await S.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign']);const env={VAPID_PUBLIC:b64u.enc(await S.exportKey('raw',vk.publicKey)),VAPID_PRIVATE:(await S.exportKey('jwk',vk.privateKey)).d};
 const ua=await S.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);const p=b64u.enc(await S.exportKey('raw',ua.publicKey)),a=b64u.enc(crypto.getRandomValues(new Uint8Array(16)));
 const doc={fields:{loja:{stringValue:'x'},subs:{arrayValue:{values:[{mapValue:{fields:{e:{stringValue:'https://push.example.com/1'},p:{stringValue:p},a:{stringValue:a}}}}]}}}};
 ok(W.lerSubs(doc).length===1,'lê inscrições do documento do Firestore');
 const calls=[];const token=await tok(good);
 globalThis.fetch=async(u,o={})=>{u=String(u);calls.push({u,o});if(u.startsWith('https://www.googleapis.com/'))return new Response(JSON.stringify({keys:KEYS}));
   if(u.includes('/documents/push/'))return u.endsWith('/U2')&&o.headers.Authorization==='Bearer '+token?new Response(JSON.stringify(doc)):new Response('{}',{status:403});
   return new Response(null,{status:201})};
 const call=(b,origin='https://vferreiras.github.io',auth='Bearer '+token)=>W.default.fetch(new Request('https://w.dev/send',{method:'POST',headers:{Origin:origin,Authorization:auth,'Content-Type':'application/json'},body:JSON.stringify(b)}),env);
 let r=await call({tipo:'div',nf:'777',para:['U1','U2','U3']});let j=await r.json();
 ok(r.status===200&&j.enviados===1&&j.semInscricao===1,'envia para quem é da loja (U2), pula sem permissão (U3) e o próprio (U1)');
 const pushCall=calls.find(c=>c.u==='https://push.example.com/1');ok(pushCall&&/^vapid t=/.test(pushCall.o.headers.Authorization)&&pushCall.o.headers['Content-Encoding']==='aes128gcm','push com VAPID e aes128gcm');
 ok((await call({tipo:'nf',para:['U2']},'https://mal.example')).status===403,'origem estranha recusada');
 ok((await call({tipo:'nf',para:['U2']},undefined,'Bearer xx')).status===401,'sem token válido recusado');
 ok((await call({tipo:'zz',para:['U2']})).status===400,'tipo desconhecido recusado');
})();
