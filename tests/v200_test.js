/* v200: aba "Minha loja" na navegação principal, para todos os perfis (decisão do
   dono, contra esconder em Minha conta só para o gestor). Só informa, nunca bloqueia:
   sem preço, sem botão de cobrança, sem linguagem de venda. Sem ler contas/ da nuvem
   (regras só do dono e ainda não publicadas): nome da loja + uso interno + contas. */
const fs = require('fs');
let ok = 0, fail = 0;
const t = (c, m) => { console.log((c ? 'ok - ' : 'FALHOU - ') + m); c ? ok++ : fail++; };
const read = f => fs.readFileSync(__dirname + '/../' + f, 'utf8');

const {renderLoja} = require('../app/js/v196-plano.js');
const html = renderLoja({loja: 'Estoque 99', contas: 12, atualizado: Date.now()});
t(html.includes('Minha') && html.includes('Estoque 99'), 'aba mostra o nome da loja');
t(html.includes('Uso interno · sem vencimento'), 'uso interno sem vencimento');
t(html.includes('12 contas cadastradas'), 'contagem de contas cadastradas');
t(html.includes('stok99.app@gmail.com'), 'contato de suporte existente');
t(renderLoja({loja: 'X', contas: 1}).includes('1 conta cadastrada'), 'singular correto');
const semNuvem = renderLoja({loja: 'X', contas: null, atualizado: null});
t(semNuvem.includes('Não foi possível atualizar'), 'sem contagem: avisa e não bloqueia');
for (const proibido of ['R$', 'Pagar', 'Pix', 'cartão', 'Mercado Pago', 'assine', 'upgrade', 'piloto', 'Em breve'])
  t(!html.includes(proibido) && !semNuvem.includes(proibido), 'sem "' + proibido + '" na aba');
t(!renderLoja({loja: '<script>x</script>', contas: 2}).includes('<script>'), 'nome da loja escapado');

const plano = read('app/js/v196-plano.js');
t(plano.includes("labels.loja='Minha loja'") && plano.includes('extraPages.loja'),
  'aba registrada na navegação principal (labels + extraPages)');
t(!plano.includes("page==='account'&&!document.getElementById('v196-plano')"),
  'tela antiga em Minha conta não duplica (só aponta para a aba)');
t(plano.includes("go(\\'loja\\')") || plano.includes('go(\'loja\')'), 'Minha conta aponta para a aba');

const core = read('app/js/core.js');
t(core.includes("['loja','⌂','Loja']"), 'barra inferior do celular tem a aba Loja');
t(read('app/css/mobile-edition.css').includes('repeat(6,minmax(0,1fr))'),
  'barra inferior com 6 colunas');
t(read('app/js/plano-aux.js').includes('loja:1'),
  'auxiliar também vê a aba (ALLOWED)');
t(read('app/js/v86.js').includes("loja:'loja'"), 'ícone de loja no conjunto SVG');
t(read('app/js/v157.js').includes('loja:1'), 'aba é tela-raiz (sem botão voltar)');

const sw = read('sw.js');
t(sw.includes("estoque99-v200") && sw.includes('app/js/v196-plano.js'),
  'sw v200 com a aba no pré-cache');
const idx = read('index.html');
t(idx.includes('estoque99-version" content="200"') && /v196-plano\.js\?v=200/.test(idx),
  'index na v200 carregando a aba');

console.log(`v200_test ${ok}/${ok + fail} ${fail ? 'FAIL' : 'PASS'}`);
process.exit(fail ? 1 : 0);
