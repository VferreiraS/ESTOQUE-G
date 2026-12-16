/* v199: texto "em estudo" sem preço na página pública + plano A só no servidor. */
'use strict';
const fs = require('fs');
const path = require('path');
const {PLANOS} = require('../functions/config.js');
let ok = 0, fail = 0;
function t(nome, cond) { if (cond) { ok++; } else { fail++; console.log('FAIL', nome); } }

const html = fs.readFileSync(path.join(__dirname, '..', 'landing', 'checkout.html'), 'utf8');
t('titulo em estudo', html.includes('<title>StoK para outras lojas · Em estudo</title>'));
t('texto do Claude', html.includes('StoK para outras lojas: em estudo') &&
  html.includes('Hoje o acesso é só por convite. Ainda não há planos à venda. Se isso mudar, as condições serão publicadas aqui.'));
t('sem promessa comercial', !/sem cobrança por usuário|equipe inteira usa|Assinatura por loja|Plano mensal/.test(html));
t('sem preco na pagina', !/R\$\s?\d|a partir de/i.test(html));
t('sem botao pagar/form', !/>Pagar</.test(html) && !/<form/i.test(html));

const a = PLANOS['stok-loja'], p = PLANOS['stok-loja-piloto'];
t('plano A 69', a && a.valor_centavos === 6900 && a.dias === 30);
t('anual 690', a.anual_centavos === 69000);
t('piloto 49', p && p.valor_centavos === 4900 && p.dias_gratis === 30 && p.meses_piloto === 6 &&
  p.preco_apos_piloto_centavos === 6900);
t('limites', a.contas_ativas_max === 20 && p.contas_ativas_max === 20);
t('tolerancia', a.tolerancia_dias === 7 && a.apos_tolerancia === 'somente-leitura');
t('suporte', /dias úteis/.test(a.suporte));

console.log(`v199_test ${ok}/${ok + fail} ${fail ? 'FAIL' : 'PASS'}`);
process.exit(fail ? 1 : 0);
