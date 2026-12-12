# Avisos com o app fechado (Web Push) — servidor grátis na Cloudflare (v193)

O app já está pronto. Falta só pôr no ar este pequeno servidor (Worker) e colar o endereço dele no app.
Enquanto o endereço não for colado, o app não manda nada e nada quebra.

**O que o aviso mostra:** só "Nova NF 12345", "NF 12345 em divergência", "Nova mensagem no chat",
"Nova atividade para você no plano". Nada de fornecedor, nomes ou texto das mensagens.

**Segurança:** o Worker só aceita quem está logado no StoK (confere o token do Firebase) e só alcança
quem é da mesma loja (as regras do Firestore decidem). A chave privada fica só no Cloudflare.

## 1. Conta grátis na Cloudflare
1. Abra https://dash.cloudflare.com/sign-up e crie a conta (não pede cartão; o plano grátis dá 100 mil pedidos por dia).
2. No computador, instale o Node.js (https://nodejs.org, versão LTS).
3. Abra o terminal na pasta `push-worker` deste projeto e rode:
   `npx wrangler login` (abre o navegador; clique em **Allow**).

## 2. Guardar as chaves (nunca no repositório)
O Claude entregou um arquivo com duas chaves (VAPID_PRIVATE e VAPID_PUBLIC).
1. `npx wrangler secret put VAPID_PRIVATE` → cole a chave **privada** e Enter.
2. `npx wrangler secret put VAPID_PUBLIC` → cole a chave **pública** e Enter.
   (A pública é esta, a mesma que já está no app:
   `BGhegdaGS7DjLMA0Y7zAGHotT6dvVs6wQNfuvUBbzAzeYkHF_nLdWtGBRqutNBOS9uhXbxDLDgwarQOI37UEr94`)
3. Guarde a chave privada num lugar seguro (gerenciador de senhas) e apague o arquivo.
   Se ela vazar: gerar um par novo, repetir os passos 2 e 4, e todos ligam os avisos de novo.

## 3. Publicar
`npx wrangler deploy` → no fim aparece o endereço, por exemplo
`https://stok-push.SEU-USUARIO.workers.dev`.

## 4. O que colar no app
Mande o endereço para o Claude (ou edite você): em `app/js/v193-push.js`, linha
`var PUSH_URL='';` → `var PUSH_URL='https://stok-push.SEU-USUARIO.workers.dev';`
Depois publicar uma versão nova (`node scripts/bump-version.mjs <N>`).

## 5. Regras do Firestore
As inscrições ficam em `push/{uid}`. Publicar as regras novas:
`firebase deploy --only firestore:rules`

## 6. Ligar no iPhone (cada pessoa)
1. iPhone com iOS 16.4 ou mais novo. No Safari: Compartilhar → **Adicionar à Tela de Início**.
2. Abrir o StoK **pelo ícone da Tela de Início** → Minha conta → **Avisos no iPhone** → **Ligar avisos** → Permitir.
3. Tocar em **Testar aviso**, fechar o app e ver o aviso chegar.
No PC (Chrome/Edge) é igual, direto no site.

## Detalhes técnicos
- `POST /send` com `Authorization: Bearer <ID token do Firebase>` e corpo `{tipo, para:[uids], nf?}`;
  tipos: `nf`, `div`, `chat`, `plano`, `teste` (teste vai só para quem pediu).
- Lê `push/{uid}` pela API REST do Firestore com o token de quem envia (sem conta de serviço).
- Origem aceita: o site do GitHub Pages e o do Firebase Hosting. Para testar em outro endereço:
  variável `ORIGENS_EXTRA` (separada por vírgula) no painel do Worker.
- Limite: 40 envios por minuto por pessoa; até 50 destinatários por envio.
- A pasta antiga `push/` era o rascunho sem login (v84); vale esta aqui.
