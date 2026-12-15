/* v196 · pagamentos (Mercado Pago SIMULADO) — lógica pura, testável em Node.
   Sem credenciais, sem rede, sem deploy. Quando o dono ativar (Blaze + conta
   Mercado Pago + credenciais no Secret Manager), as Cloud Functions chamam
   estas funções com o cliente real. Regras que não mudam:
   - preço vem do servidor (plano), nunca do navegador;
   - redirect não prova pagamento: webhook valida assinatura e reconsulta a API;
   - cada evento é processado uma única vez (idempotência);
   - Access Token e segredo do webhook só no Secret Manager, nunca aqui. */
'use strict';
const crypto = require('crypto');

/* Cria o pedido e a preferência de checkout (Checkout Pro) a partir do plano do servidor. */
function criarPedido({conta, plano, agora}) {
  if (!conta || !conta.id || !conta.dono) throw new Error('conta inválida');
  if (!plano || !plano.id || !Number.isInteger(plano.valor_centavos) || plano.valor_centavos <= 0)
    throw new Error('plano inválido');
  const pedido = {
    id: 'ped_' + crypto.randomUUID().replace(/-/g, ''),
    contaId: conta.id, dono: conta.dono, plano: plano.id,
    valor_centavos: plano.valor_centavos, moeda: 'BRL',
    status: 'pendente', criado: agora || Date.now(), pago_em: null,
  };
  const preferencia = {
    items: [{id: plano.id, title: 'StoK · ' + (plano.nome || 'Plano'), quantity: 1,
             currency_id: 'BRL', unit_price: plano.valor_centavos / 100}],
    external_reference: pedido.id, // nunca o id da loja
    notification_url: 'https://<functions>/webhookMercadoPago',
    back_urls: {success: 'https://<app>/?plano=confirmando', pending: 'https://<app>/?plano=confirmando',
                failure: 'https://<app>/?plano=recusado'},
    auto_return: 'approved',
  };
  return {pedido, preferencia};
}

/* Valida a assinatura do webhook (x-signature: ts=...,v1=hmac) no formato do Mercado Pago. */
function validarAssinatura({segredo, dataId, requestId, xSignature}) {
  if (!segredo || !xSignature) return false;
  const partes = Object.fromEntries(String(xSignature).split(',').map(p => p.trim().split('=')));
  if (!partes.ts || !partes.v1) return false;
  const manifesto = `id:${String(dataId).toLowerCase()};request-id:${requestId};ts:${partes.ts};`;
  const esperado = crypto.createHmac('sha256', segredo).update(manifesto).digest('hex');
  const a = Buffer.from(esperado), b = Buffer.from(partes.v1);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/* Processa um pagamento já reconsultado na API. `jaProcessados` = Set de ids de evento/pagamento.
   Retorna a ação; quem grava (transação no Firestore) é a function. */
function processarPagamento({pedido, pagamento, jaProcessados, agora}) {
  if (!pedido || !pagamento) return {acao: 'ignorar', motivo: 'sem pedido/pagamento'};
  if (jaProcessados && jaProcessados.has(String(pagamento.id)))
    return {acao: 'ignorar', motivo: 'duplicado'};
  if (pagamento.external_reference !== pedido.id)
    return {acao: 'ignorar', motivo: 'pedido não bate'};
  const valorCentavos = Math.round(Number(pagamento.transaction_amount) * 100);
  if (valorCentavos !== pedido.valor_centavos || pagamento.currency_id !== 'BRL')
    return {acao: 'ignorar', motivo: 'valor/moeda não bate'};
  if (pagamento.status === 'approved') {
    if (pedido.status === 'pago') return {acao: 'ignorar', motivo: 'já pago'};
    const dias = pedido.dias || 30;
    return {acao: 'liberar', pedido: {...pedido, status: 'pago', pago_em: agora || Date.now()},
            valido_ate: (agora || Date.now()) + dias * 86400000};
  }
  if (['rejected', 'cancelled'].includes(pagamento.status))
    return {acao: 'recusar', pedido: {...pedido, status: 'recusado'}};
  if (['refunded', 'charged_back'].includes(pagamento.status))
    return {acao: 'estornar', pedido: {...pedido, status: 'estornado'}};
  return {acao: 'aguardar', motivo: 'status ' + pagamento.status};
}

/* Cliente simulado: imita a API do Mercado Pago para testes locais. */
function mercadoPagoSimulado(pagamentos) {
  return {
    async criarPreferencia(pref) {
      return {id: 'pref_simulada', init_point: 'https://www.mercadopago.com.br/checkout/v1/redirect?pref_id=pref_simulada',
              external_reference: pref.external_reference};
    },
    async consultarPagamento(id) {
      const p = (pagamentos || {})[id];
      if (!p) { const e = new Error('pagamento não encontrado'); e.status = 404; throw e; }
      return p;
    },
  };
}

module.exports = {criarPedido, validarAssinatura, processarPagamento, mercadoPagoSimulado};
