/* v180: chave NF-e (DV módulo 11 + extração), busca tolerante (MiniSearch) e polyfill barcode-detector sob demanda. 390×844. */
const L=require('./lib.js');const {ok,until}=L;
const U='http://localhost:8000/index.html';
(async()=>{const b=await L.chromium.launch();const errs=[],cons=[];
 const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const P=await c.newPage();P.on('pageerror',e=>errs.push(e.message));P.on('console',m=>{if(m.type()==='error')cons.push(m.text())});
 await P.goto(U);await P.waitForTimeout(2500);
 ok(await P.evaluate(()=>typeof window.MiniSearch==='undefined'&&typeof window.BarcodeDetectionAPI==='undefined'),'vendors não carregam na abertura');
 await L.signup(P,'vferreiras','Loja Teste');
 await P.evaluate(()=>{if(authSession.payload.role!=='gestor'){authSession.payload.role='gestor';try{applyRole()}catch(e){}}});
 await P.addStyleTag({content:'#alert-popup,#toast{display:none!important}'});
 /* chave válida gerada calculando o DV: SP, 2026-11, CNPJ 12345678000195, modelo 55, série 1, nº 843114 */
 const k43='35'+'2611'+'12345678000195'+'55'+'001'+'000843114'+'1'+'12345678';
 const r=await P.evaluate(k43=>{const k=k43+e99Chave.dv(k43),bad=k.slice(0,43)+((+k[43]+1)%10);return {k,v:e99Chave.valida(k),bad:e99Chave.valida(bad),x:e99Chave.extrai(k),short:e99Chave.valida('123')}},k43);
 ok(r.v===true,'chave válida aceita ('+r.k+')');ok(r.bad===false&&r.short===false,'chave com DV errado e curta recusadas');
 ok(r.x.uf==='SP'&&r.x.ano==='2026'&&r.x.mes==='11'&&r.x.cnpj==='12345678000195'&&r.x.modelo==='55'&&r.x.series==='1'&&r.x.number==='843114','extração de UF, ano/mês, CNPJ, modelo, série e número');
 /* editor: DV errado mostra aviso; válida preenche só vazios */
 await P.evaluate(()=>{go('nfs');openEditor('nf')});await P.waitForTimeout(600);
 await P.fill('#editor [name=accessKey]',r.k.slice(0,43)+((+r.k[43]+1)%10));await P.waitForTimeout(200);
 ok(await P.evaluate(()=>/Chave inválida \(dígito verificador\)/.test((document.getElementById('v180-chave-aviso')||{}).textContent||'')),'aviso "Chave inválida (dígito verificador)"');
 await P.evaluate(()=>{document.getElementById('editor').elements.namedItem('series').value='7'});
 await P.fill('#editor [name=accessKey]',r.k);await P.waitForTimeout(300);
 const f=await P.evaluate(()=>{const g=n=>document.getElementById('editor').elements.namedItem(n).value;return {n:g('number'),s:g('series'),c:g('cnpj'),a:!!document.getElementById('v180-chave-aviso')}});
 ok(f.n==='843114'&&f.c==='12345678000195'&&f.s==='7'&&!f.a,'chave válida preenche vazios e mantém o digitado ('+JSON.stringify(f)+')');
 await P.evaluate(()=>{try{closeModal()}catch(e){}const m=document.querySelector('dialog[open]');if(m)m.close()});
 /* busca tolerante */
 await P.evaluate(async()=>{state.nfs=[{id:'n1',number:'843114',supplier:'Laticínios Serra Azul',date:'2026-11-28',arrivalTime:'08:30',status:'Pendente',owner:'',notes:'',volumes:4}];await save();render()});
 await P.keyboard.press('Control+k').catch(()=>{});
 await P.evaluate(()=>{const b=document.querySelector('.e99-search-btn');if(b)b.click()});
 await until(P,()=>typeof window.MiniSearch==='function',null,5000);
 ok(await P.evaluate(()=>typeof window.MiniSearch==='function'),'MiniSearch carregado ao abrir a busca');
 await P.fill('#e99-sx-q','laticinos sera');await P.waitForTimeout(500);
 ok(await P.evaluate(()=>/843114/.test(document.getElementById('e99-sx-res').textContent)),'busca acha a NF com erro de digitação');
 await P.keyboard.press('Escape');
 /* polyfill forçado */
 const fm=await P.evaluate(async()=>{delete window.BarcodeDetector;await e99Need('bdpoly');e99InstallBdPoly();return {poly:!!(BarcodeDetector&&BarcodeDetector.__e99poly),f:await BarcodeDetector.getSupportedFormats()}});
 ok(fm.poly,'polyfill instalado sob demanda');
 ok(['ean_13','ean_8','code_128','code_39','itf','qr_code','data_matrix'].every(x=>fm.f.includes(x)),'formatos suportados: '+fm.f.length);
 const det=await P.evaluate(async()=>{const c=document.createElement('canvas');c.width=c.height=32;const d=new BarcodeDetector({formats:['ean_13','code_128']});const a=await d.detect(c);return Array.isArray(a)});
 ok(det,'detect() roda com o .wasm local');
 ok(!cons.some(t=>/jsdelivr|wasm/i.test(t)),'sem erro de console do polyfill'+(cons.length?': '+cons.join(' | '):''));
 ok(!errs.length,'sem erros de página'+(errs.length?': '+errs.join(' | '):''));
 await b.close()})();
