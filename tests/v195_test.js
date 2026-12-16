/* v195: prévia de saldo (app/js/v195-previa-saldo.js).
   Lógica pura testada em Node; presença no pré-cache e no index conferida.
   Só exibição na conferência física (Esperado × Recebido) e no campo Volumes. */
const fs=require('fs');
let fails=0;const ok=(c,m)=>{console.log((c?'ok - ':'FALHOU - ')+m);if(!c)fails++};
const {previa,previaVolumes}=require('../app/js/v195-previa-saldo.js');
ok(previa(48,'36').texto==='⚠ Esperado 48 → recebido 36 · faltam 12.','saída/falta: 48 → 36 faltam 12');
ok(previa(48,'48').estado==='ok','confere quando igual');
ok(previa(48,'60').texto.includes('sobram 12'),'sobra sinalizada');
ok(previa(48,'-1').estado==='alerta','negativo alerta com texto');
ok(previa(48,'')===null,'vazio = sem prévia (não contado)');
ok(previa(1.5,'1,5').estado==='ok','decimal com vírgula');
ok(previaVolumes('48','36').texto==='Volumes: 48 → 36 (−12) ao salvar.','volumes: 48 → 36');
ok(previaVolumes('48','48')===null,'volumes sem mudança = sem prévia');
ok(previaVolumes('48','-2').estado==='alerta','volumes negativos alertam');
const sw=fs.readFileSync(__dirname+'/../sw.js','utf8');
ok(/estoque99-v(19[5-9]|20\d)/.test(sw)&&/app\/js\/v195-previa-saldo\.js/.test(sw)&&/app\/css\/v195-previa-saldo\.css/.test(sw),'sw v195 com js+css no pré-cache');
const idx=fs.readFileSync(__dirname+'/../index.html','utf8');
ok(/v195-previa-saldo\.js\?v=(19[5-9]|20\d)/.test(idx)&&/v195-previa-saldo\.css\?v=(19[5-9]|20\d)/.test(idx),'index carrega js+css v195');
if(fails){console.error(fails+' falha(s)');process.exit(1)}
console.log('v195_test: tudo ok');
