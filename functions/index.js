/* v196 · Cloud Functions de pagamento — PRONTO, NÃO PUBLICADO.
   Para ativar (decisão do dono): plano Blaze, conta de vendedor no Mercado Pago,
   credenciais no Secret Manager (MP_ACCESS_TOKEN, MP_WEBHOOK_SECRET) e
   `firebase deploy --only functions`. Sem isso, nada aqui roda nem cobra.
   A lógica testável fica em pagamentos.js (Mercado Pago simulado nos testes). */
'use strict';
const {criarPedido, validarAssinatura, processarPagamento} = require('./pagamentos');

let admin = null, functions = null;
try { admin = require('firebase-admin'); functions = require('firebase-functions'); } catch (e) { /* ambiente de teste sem deps */ }

if (admin && functions) {
  admin.initializeApp();
  const db = admin.firestore();

  /* App chama com {contaId, planoId}; preço e dono são conferidos no servidor. */
  exports.criarCobranca = functions.https.onCall(async (data, ctx) => {
    if (!ctx.auth) throw new functions.https.HttpsError('unauthenticated', 'Entre na conta.');
    const contaSnap = await db.collection('contas').doc(String(data.contaId)).get();
    const planoSnap = await db.collection('planos').doc(String(data.planoId)).get();
    if (!contaSnap.exists || contaSnap.data().dono !== ctx.auth.uid)
      throw new functions.https.HttpsError('permission-denied', 'Conta não é sua.');
    if (!planoSnap.exists) throw new functions.https.HttpsError('not-found', 'Plano não existe.');
    const {pedido, preferencia} = criarPedido({
      conta: {id: contaSnap.id, dono: ctx.auth.uid},
      plano: {id: planoSnap.id, ...planoSnap.data()},
    });
    await db.collection('pedidos').doc(pedido.id).set({...pedido, dias: planoSnap.data().dias || 30});
    // TODO dono: chamar a API do Mercado Pago com MP_ACCESS_TOKEN (Secret Manager)
    // e devolver init_point. Sem credencial configurada, não gera cobrança real.
    return {pedidoId: pedido.id, preferencia, checkout: null, aviso: 'cobrança não ativada'};
  });

  /* Webhook: valida assinatura, reconsulta o pagamento na API e libera na transação. */
  exports.webhookMercadoPago = functions.https.onRequest(async (req, res) => {
    const dataId = (req.query && req.query['data.id']) || (req.body && req.body.data && req.body.data.id);
    const ok = validarAssinatura({
      segredo: process.env.MP_WEBHOOK_SECRET, dataId,
      requestId: req.headers['x-request-id'], xSignature: req.headers['x-signature'],
    });
    if (!ok) { res.status(401).send('assinatura inválida'); return; }
    // TODO dono: consultar GET /v1/payments/{dataId} com MP_ACCESS_TOKEN e então
    // processarPagamento + transação (pedidos/eventos_pagamento/contas.valido_ate).
    res.status(200).send('ok');
  });
}

module.exports = {criarPedido, validarAssinatura, processarPagamento};
