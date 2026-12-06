# Estoque 99 · Lojas G

Sistema de estoque, tarefas e notas fiscais que funciona no **computador**, no **iPhone/iPad** e no **Android**.
Tudo roda no navegador; os dados ficam salvos (criptografados) no próprio aparelho.

## Publicar o site (uma vez só)

1. No GitHub, abra o repositório → **Settings** → **Pages**.
2. Em **Source**, escolha **Deploy from a branch**.
3. Escolha a branch (`main`, ou a branch destas mudanças) e a pasta **/ (root)** → **Save**.
4. Em 1–2 minutos o site fica em: **https://vferreiras.github.io/ESTOQUE-G/**

> Por que publicar? No iPhone, abrir o arquivo `.html` pelo app Arquivos só mostra uma prévia:
> o login, a câmera e a criptografia não funcionam. Pelo endereço `https://` tudo funciona.

## Usar no iPhone / iPad (Safari)

1. Abra **https://vferreiras.github.io/ESTOQUE-G/** no Safari.
2. Toque em **Compartilhar** (quadrado com seta para cima).
3. Toque em **Adicionar à Tela de Início** → **Adicionar**.
4. Abra pelo ícone **Estoque 99**: abre em tela cheia e funciona sem internet.

## Usar no Android (Chrome)

Abra o endereço no Chrome e toque em **Instalar** (aviso na tela de login) ou em **⋮ → Instalar app**.

## Usar no computador (Chrome ou Edge)

Abra o endereço. Para ter um ícone de app, clique no ícone de instalar na barra de endereço.
O arquivo `index.html` também pode ser aberto direto no computador.

## Usar a IA (OmniRoute ou Ollama) no computador

A IA é opcional e roda no seu computador. Ela não funciona no celular, porque o celular não alcança o programa instalado no computador.

1. **Ollama** (mais simples): instale em https://ollama.com e baixe um modelo, por exemplo `ollama pull qwen2.5:3b`.
2. **OmniRoute** (opcional): instale com `npm i -g omniroute` (exige Node.js 22.22.2 ou mais novo) e rode `omniroute`. Conecte um provedor no painel (http://localhost:20128) e copie a chave de API.
3. Dê dois cliques em **iniciar-site.bat** (Windows) ou rode **./iniciar-site.sh** (Mac/Linux). O site abre em http://localhost:8000.
4. Vá em **Assistente**, toque em **Usar Ollama** (ou **Usar OmniRoute**), depois em **Testar conexão**, marque **Ativar**, salve e use **Perguntar à IA**.

Não abra o `index.html` com duplo clique para usar o Ollama: o Ollama bloqueia páginas abertas direto do arquivo. O OmniRoute funciona de qualquer jeito.

Se você usar o endereço publicado no GitHub Pages, o Ollama precisa ser iniciado com `OLLAMA_ORIGINS=https://vferreiras.github.io`.

## Sincronização entre aparelhos (Firebase, opcional)

Por padrão, os cadastros ficam **só no aparelho** (veja "Importante sobre os dados" abaixo).
Para sincronizar entre celular e computador — e entre as pessoas da equipe — dá para ligar
a sincronização com o Firebase (plano gratuito, sem cartão). O que sobe para a nuvem é o
**mesmo arquivo criptografado** de sempre: sem a senha da conta, ninguém lê o conteúdo.

1. **Antes de tudo, faça backup em cada aparelho:** Minha conta → Exportar conta protegida.
2. Crie um projeto no [console do Firebase](https://console.firebase.google.com), plano Spark
   (gratuito). Ative o **Firestore** (modo de produção) e o login **anônimo**
   (Authentication → Sign-in method → Anonymous).
3. No projeto, copie a configuração web e cole no lugar de `FIREBASE_CONFIG_PLACEHOLDER`
   em `js/sync.js` (está marcado no começo do arquivo).
4. Publique as regras de segurança do arquivo `firestore.rules` (na raiz do repositório):
   `firebase deploy --only firestore:rules` (precisa do Firebase CLI).
5. Publique o site e entre com a mesma conta em cada aparelho. O status aparece ao lado
   do aviso de salvamento: "● Sincronizado", "⏳ Sincronização pendente" ou
   "⚠ Conflito de sincronização".

- Sem internet, o app funciona normal e envia quando a conexão voltar.
- Se dois aparelhos mudarem a conta ao mesmo tempo, aparece uma tela para escolher qual
  versão fica — nada é apagado sem você decidir.
- Se a conta ficar grande demais (geralmente por fotos de planos), a sincronização pausa
  com aviso. Remova fotos antigas para voltar a sincronizar.
- Sem a configuração do Firebase, a sincronização fica desligada e o app continua
  funcionando só no aparelho, como antes.

## Importante sobre os dados

- Os cadastros ficam **só no aparelho e navegador** onde foram feitos, a menos que a
  sincronização (acima) esteja ligada. Celular e computador **não sincronizam sozinhos**.
- Para levar uma conta para outro aparelho: **Minha conta → Exportar conta protegida** e, no outro aparelho,
  **Importar conta protegida** na tela de login (com a mesma senha).
- Se você já usava o arquivo HTML antigo, exporte a conta nele e importe no site: o site começa vazio.
- Faça backups com frequência. Limpar os dados do navegador apaga as contas.

## Arquivos

| Arquivo | Para que serve |
| --- | --- |
| `index.html` | Estrutura da página (o código foi dividido em `css/` e `js/`) |
| `css/` | Estilos: `base.css`, `theme.css`, `mobile.css`, `vendor/flatpickr.css` |
| `js/` | Código: `app.js`, `alerts.js`, `assistant.js`, `plans.js`, `auth.js`, `nfs.js`, `consultas.js`, `sound.js`, `ai.js`, `learn.js`, `sync.js`, `theme.js`, `effects.js`, `device.js` e `vendor/` (ZXing, Fuse.js, Flatpickr) |
| `js/sync.js` | Sincronização com Firebase Firestore (desligada até colar a config) |
| `firestore.rules` | Regras de segurança do Firestore (publicar com o Firebase CLI) |
| `manifest.webmanifest` | Nome, cores e ícones para instalar como app |
| `sw.js` | Permite abrir sem internet (cache `estoque99-v183`) |
| `icons/` | Ícones do app (iPhone, Android, computador) |
| `iniciar-site.bat` / `iniciar-site.sh` | Abrem o site em localhost:8000 para usar a IA no computador |
