/* v199 · Plano A aprovado pelo dono em 15/12/2026 (recomendação do Claude).
   Configuração do SERVIDOR: o preço nunca vai para a página pública.
   Nada cobra ainda: falta titularidade, deploy das regras, Blaze e
   conta de vendedor no Mercado Pago. Ao ativar, gravar estes documentos
   em `planos/{id}` no Firestore (escrita só do servidor) — ou ler daqui.
   Documento modelo de `planos/stok-loja`:
     { nome, valor_centavos, dias, contas_ativas_max, suporte,
       tolerancia_dias, apos_tolerancia }
   Documento modelo de `planos/stok-loja-piloto`:
     { nome, valor_centavos, dias, meses_piloto, dias_gratis,
       preco_apos_piloto_centavos, contas_ativas_max, suporte,
       tolerancia_dias, apos_tolerancia } */
'use strict';

const PLANOS = {
  // Plano único por loja.
  'stok-loja': {
    id: 'stok-loja',
    nome: 'StoK Loja',
    valor_centavos: 6900, // R$ 69/mês
    dias: 30,
    anual_centavos: 69000, // R$ 690/ano (10 meses), só depois do piloto
    contas_ativas_max: 20,
    suporte: 'e-mail em dias úteis',
    tolerancia_dias: 7,
    apos_tolerancia: 'somente-leitura',
  },
  // Piloto: até 3 lojas, 30 dias grátis sem cartão, depois R$ 49/mês
  // por 6 meses, com reajuste para R$ 69 combinado por escrito.
  'stok-loja-piloto': {
    id: 'stok-loja-piloto',
    nome: 'StoK Loja (piloto)',
    valor_centavos: 4900, // R$ 49/mês
    dias: 30,
    dias_gratis: 30,
    meses_piloto: 6,
    preco_apos_piloto_centavos: 6900,
    contas_ativas_max: 20,
    suporte: 'e-mail em dias úteis',
    tolerancia_dias: 7,
    apos_tolerancia: 'somente-leitura',
  },
};

module.exports = {PLANOS};
