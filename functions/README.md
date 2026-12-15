# Functions de pagamento (v196) — pronto, não publicado

Lógica em `pagamentos.js`, testada com Mercado Pago simulado (`tests/v196_test.js`).
Nada aqui cobra: sem credenciais, sem deploy, sem Blaze.

Para ativar (decisão do dono):

1. Resolver a titularidade do StoK (acordo por escrito) e definir preço/cancelamento.
2. Conta de vendedor no Mercado Pago; criar aplicação e credenciais.
3. Firebase plano Blaze; segredos no Secret Manager: `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`.
4. Completar os TODOs de `index.js` (criar preferência e reconsultar pagamento na API).
5. Gravar `planos/{id}` e o plano interno da loja atual; só então ativar `assinaturaOk` nas regras.
6. `firebase deploy --only functions,firestore:rules` e piloto com pagamento real de valor baixo + estorno.
