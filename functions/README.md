# Functions de pagamento (v196, plano A na v199) — pronto, não publicado

Plano A aprovado pelo dono em 15/12/2026, em `config.js` (só servidor,
preço nunca na página pública): plano único por loja R$ 69/mês
(anual R$ 690 depois do piloto), piloto R$ 49/mês por 6 meses após
30 dias grátis, até 20 contas ativas por loja, suporte por e-mail em
dias úteis, tolerância de 7 dias e depois somente leitura.

Lógica em `pagamentos.js`, testada com Mercado Pago simulado (`tests/v196_test.js`).
Nada aqui cobra: sem credenciais, sem deploy, sem Blaze.

Para ativar (decisão do dono):

1. Resolver a titularidade do StoK (acordo por escrito) e definir cancelamento/reembolso (preço do plano A já aprovado, ver `config.js`).
2. Conta de vendedor no Mercado Pago; criar aplicação e credenciais.
3. Firebase plano Blaze; segredos no Secret Manager: `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`.
4. Completar os TODOs de `index.js` (criar preferência e reconsultar pagamento na API).
5. Gravar `planos/{id}` a partir de `config.js` e o plano interno da loja atual; só então ativar `assinaturaOk` nas regras.
6. `firebase deploy --only functions,firestore:rules` e piloto com pagamento real de valor baixo + estorno.
