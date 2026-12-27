/* v201: entrada no padrão das 7 funções, só o real — sem abas/cadastro, sem
   Google/Apple falsos, "Continuar com e-mail" revela o formulário real, arte
   full-bleed, Privacidade/Termos curtos e etiqueta "Último uso" local. */
const fs = require('fs');
let ok = 0, fail = 0;
const t = (c, m) => { console.log((c ? 'ok - ' : 'FALHOU - ') + m); c ? ok++ : fail++; };
const read = f => fs.readFileSync(__dirname + '/../' + f, 'utf8');
const js = read('app/js/v201-entrada.js'), css = read('app/css/v201-entrada.css');
const idx = read('index.html'), sw = read('sw.js');

t(js.includes('Continuar com e-mail') && js.includes('v201-open'), 'botão revela o formulário real');
t(!/Continuar com (Google|Apple)/.test(js) && !js.includes('authSetMode'), 'sem Google/Apple falsos e sem cadastro na entrada');
t(js.includes('Último uso') && js.includes('ultimo-metodo'), 'etiqueta Último uso guardada no aparelho');
t(js.includes("authMode==='login'") && js.includes('authPending') && js.includes('authRecoveryShow'),
  'gate só no login comum (recuperação/pendente/signup intactos)');
t(css.includes('100dvh') && css.includes('inicio-galpao.jpg') && css.includes('min-height:56px'),
  'arte full-bleed com botões embaixo e toque 44px+');
t(css.includes('background:#050505') && !css.includes('#fffcf5'), 'tema escuro, sem caixa branca');
t(read('app/js/login-clean.js').includes('Privacidade') && read('app/js/lgpd.js').includes('legal-links'),
  'Privacidade/Termos curtos no rodapé mantidos');
t(read('app/js/v127.js').includes('auth-owner'), 'contas só pelo gestor (v127) preservado');
t(idx.includes('estoque99-version" content="201"') && /v201-entrada\.js\?v=201/.test(idx),
  'index na v201 carregando a entrada nova');
t(sw.includes('estoque99-v201') && sw.includes('app/js/v201-entrada.js') && sw.includes('app/css/v201-entrada.css'),
  'sw v201 com a entrada no pré-cache');
console.log(`v201_test ${ok}/${ok + fail} ${fail ? 'FAIL' : 'PASS'}`);
process.exit(fail ? 1 : 0);
