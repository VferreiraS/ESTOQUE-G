/* v196: base SaaS — regras (leitura lateral fechada, nível por loja, contas/pedidos),
   tela Plano e functions com Mercado Pago simulado. Verificação estática + lógica em Node
   (emulador do Firestore não roda neste ambiente: sem Java/Playwright). */
const fs = require('fs'), crypto = require('crypto');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok - ' : 'FALHOU - ') + m); if (!c) fails++; };
const rules = fs.readFileSync(__dirname + '/../firestore.rules', 'utf8');
for (const col of ['perfis', 'membros'])
  ok(new RegExp('match /' + col + '/\\{uid\\} \\{\\s*//[^\\n]*\\n?\\s*allow read: if isLojaId\\(loja\\) && \\(temAcesso\\(loja\\) \\|\\| isOwner\\(uid\\)\\)').test(rules)
     || rules.includes('match /' + col + '/{uid}') && !rules.includes('match /' + col + '/{uid} {\n        allow read: if isAuthenticated()'),
     col + ': leitura só com acesso ou próprio doc');
for (const col of ['digitando', 'lidos', 'reacoes', 'fixada'])
  ok(rules.includes('match /lojas/{loja}/' + col + '/') && new RegExp(col + '[\\s\\S]{0,200}allow read: if isLojaId\\(loja\\) && temAcesso\\(loja\\)').test(rules),
     col + ': leitura só com acesso');
ok(/erros\/\{id\} \{[\s\S]{0,300}allow read: if isLojaId\(loja\) && \(isVerif\(\) \|\| isRobot\(\)\)/.test(rules), 'erros: só administrador/robô');
ok(!/allow read: if isAuthenticated\(\) && isLojaId\(loja\)/.test(rules), 'nenhuma leitura lateral restante');
ok(rules.includes("function nivelAux(loja) { return papelLoja(loja) == 'auxiliar'; }"), 'nível auxiliar é por loja, não global');
ok(rules.includes('souGestorLoja(loja)'), 'gestor por loja pode gravar papéis da própria loja');
ok(rules.includes('match /contas/{contaId}') && rules.includes('match /pedidos/{pedidoId}')
   && rules.includes('match /eventos_pagamento/{eventoId}') && rules.includes('match /planos/{planoId}'),
   'base comercial nas regras (contas/pedidos/eventos/planos)');
ok((rules.match(/allow write: if false;/g) || []).length >= 4, 'cliente não grava conta/pedido/evento/plano');
ok(rules.includes('function assinaturaOk(loja) { return true; }'), 'validade preparada mas NÃO ativa (loja atual não trava)');

const {estadoPlano, fmtValor} = require('../app/js/v196-plano.js');
ok(estadoPlano(null) === 'interno', 'sem conta = plano interno');
ok(estadoPlano({status: 'pago', valido_ate: Date.now() - 1}) === 'vencido', 'pago vencido vira vencido');
ok(estadoPlano({status: 'pendente'}) === 'pendente', 'pendente = confirmando pagamento');
ok(fmtValor(4990) === 'R$ 49,90' && fmtValor(undefined) === 'R$ —', 'valor formatado/placeholder');

const {criarPedido, validarAssinatura, processarPagamento, mercadoPagoSimulado} = require('../functions/pagamentos.js');
(async () => {
  const {pedido, preferencia} = criarPedido({conta: {id: 'conta1', dono: 'uid1'},
    plano: {id: 'mensal', nome: 'Mensal', valor_centavos: 4990}, agora: 1000});
  ok(pedido.valor_centavos === 4990 && pedido.status === 'pendente', 'pedido com preço do servidor');
  ok(preferencia.external_reference === pedido.id && preferencia.items[0].unit_price === 49.9,
     'preferência Checkout Pro com external_reference = pedido (nunca id da loja)');
  const mp = mercadoPagoSimulado({123: {id: 123, external_reference: pedido.id,
    transaction_amount: 49.9, currency_id: 'BRL', status: 'approved'}});
  const pag = await mp.consultarPagamento(123);
  const r = processarPagamento({pedido, pagamento: pag, jaProcessados: new Set(), agora: 2000});
  ok(r.acao === 'liberar' && r.valido_ate === 2000 + 30 * 86400000, 'pagamento aprovado libera 30 dias');
  ok(processarPagamento({pedido, pagamento: pag, jaProcessados: new Set(['123'])}).acao === 'ignorar',
     'webhook duplicado é ignorado (idempotência)');
  ok(processarPagamento({pedido, pagamento: {...pag, transaction_amount: 1}}).acao === 'ignorar',
     'valor divergente não libera');
  ok(processarPagamento({pedido, pagamento: {...pag, status: 'rejected'}}).acao === 'recusar', 'recusado marca recusado');
  ok(processarPagamento({pedido, pagamento: {...pag, status: 'refunded'}}).acao === 'estornar', 'estorno marca estornado');
  const segredo = 'segredo-teste', ts = '1700000000';
  const v1 = crypto.createHmac('sha256', segredo).update(`id:123;request-id:req1;ts:${ts};`).digest('hex');
  ok(validarAssinatura({segredo, dataId: '123', requestId: 'req1', xSignature: `ts=${ts},v1=${v1}`}),
     'assinatura do webhook válida');
  ok(!validarAssinatura({segredo, dataId: '999', requestId: 'req1', xSignature: `ts=${ts},v1=${v1}`}),
     'assinatura adulterada recusada');

  const sw = fs.readFileSync(__dirname + '/../sw.js', 'utf8');
  ok(/estoque99-v(19[6-9]|20\d)/.test(sw) && sw.includes('app/js/v196-plano.js') && sw.includes('app/css/v196-plano.css'),
     'sw com tela Plano no pré-cache');
  const idx = fs.readFileSync(__dirname + '/../index.html', 'utf8');
  ok(/v196-plano\.js\?v=(19[6-9]|20\d)/.test(idx) && !idx.includes('Grupo Ferreira'), 'index carrega Plano e sem Grupo Ferreira S/A');
  const priv = fs.readFileSync(__dirname + '/../privacidade.html', 'utf8');
  ok(!priv.includes('lojasg.com.br') && priv.includes('stok99.app@gmail.com') && !priv.includes('interno e gratuito'),
     'privacidade sem e-mail da Lojas G e sem "interno e gratuito"');
  if (fails) { console.error(fails + ' falha(s)'); process.exit(1); }
  console.log('v196_test: tudo ok');
})();
