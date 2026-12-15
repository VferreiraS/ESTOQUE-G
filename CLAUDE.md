# Regras do projeto StoK · Estoque 99

- Responda ao usuário em português do Brasil, curto e simples (ele lê no celular).
- Trabalhe no branch `claude/mobile-desktop-compatibility-tkbd2w`. Não abra PR sem pedido.
- Antes de cada commit, confira no diff que nenhuma chave de API (Groq, Gemini) nem senha entrou. Nunca grave chaves nem senhas no repositório. Exceção autorizada pelo usuário: o `firebaseConfig` público (apiKey do Firebase) fica no `cloud-js`. A senha da conta do robô (`robo@stok-e99.app`) nunca vai para o repositório.
- Toda publicação sobe a versão em três lugares: `<meta name="estoque99-version">` do `index.html` e do `robo.html` (hoje só redireciona para o app; IA removida na v121 — não há mais robô, agentes nem configuração de IA), e `CACHE` do `sw.js` — e, desde a v135, o `?v=` dos arquivos `app/` no `index.html`. Use `node scripts/bump-version.mjs <N>`, que faz tudo e confere.
- O site é só tema escuro. Não reintroduza modo claro.
- **Sempre salvar no Google (pedido do usuário):** depois de cada publicação, salvar no Google Drive do usuário, na pasta "Stok — Estoque 99" (id `1RYdNvtXOLyySWcU_U1UNZEzwtA7N7Er-`), uma entrada no histórico de versões (versão, data, o que mudou) e uma cópia de `index.html`, `robo.html`, `sw.js`, `manifest.webmanifest` e `README.md` numa subpasta da versão. Se o Google recusar (permissão), avisar o usuário em uma linha.
- A planilha do Google é atualizada pelo próprio app (bloco `sheets-js` + `apps-script/planilha.gs`).
- Nuvem: Firebase do projeto `gen-lang-client-0167474823` (Auth e-mail/senha + Firestore `(default)` em São Paulo, plano grátis). Regras em `firestore.rules`; publicar com `firebase deploy --only firestore:rules,hosting` (site `gen-lang-client-0167474823-295e1`). O outro site do projeto (`gen-lang-client-0167474823.web.app`) é de outro app: não mexer.
- Testes: `bash tests/run.sh` (servidor local e emulador do Firebase). Rodar antes de cada publicação.
- Segundo gestor: tarefa agendada diária confere o site, corrige o que for pequeno e seguro, envia o correio (`node tests/robo_correio.js`) e manda relatório para ferreiravitorhugo819@gmail.com e 99.estoque@lojasg.com.br.
- Forma de trabalho (pedido do usuário): o agente principal não executa o trabalho; planeja e delega cada tarefa a um subagente (um por tarefa, os independentes em paralelo) e lê só os relatórios. Modelos: Fable — arquitetura, bugs complexos e revisão de código; Opus — edições, testes, documentação e refatoração; Haiku — pesquisas e resumos. Especificar o modelo em cada chamada.

---

## Aviso automático ao Claude (pedido do usuário — 22/10/2026)

**Regra permanente:** sempre que Grok, um bot, Actions ou qualquer agente alterar o app, **atualizar esta seção** no mesmo ciclo de trabalho. O Claude deve ler isto no início de cada sessão.

### Estado atual do site
- **Versão:** 196 (`meta estoque99-version` + `CACHE` `estoque99-v196` no `sw.js` + `?v=196` nos arquivos `app/`), publicada em 15/12/2026 no GitHub Pages (Firebase Hosting ainda na versão anterior: deploy sem login neste ambiente; publicar com `firebase deploy --only hosting`). Subir versão: `node scripts/bump-version.mjs <N>` (meta do index.html e robo.html, CACHE do sw.js e todos os `?v=`; confere que cada arquivo existe e está no pré-cache).
- **Branch de deploy:** `claude/mobile-desktop-compatibility-tkbd2w` → GitHub Pages (`pages.yml`).
- **URL:** https://vferreiras.github.io/ESTOQUE-G/
- Contas são **locais** (localStorage cifrado AES-GCM + PBKDF2). Não há servidor central de estoque.
- Histórico completo de versões e pendências antigas: `docs/HISTORICO.md` (ler só quando precisar de detalhe antigo).

### Última versão publicada — não desfazer sem pedido

| Versão | O quê |
|--------|--------|
| v196 | **Base SaaS por loja (inerte, nada cobra)** — conclusões com o Claude: (1) furo de leitura lateral fechado em `firestore.rules`: `perfis/membros` só com `temAcesso` ou próprio doc, `digitando/lidos/reacoes/fixada` só com acesso (leitura e escrita; remover da equipe = apagar `acesso/{uid}`), `erros` só administrador/robô; app tenta ouvir de novo se assinou antes da prova (`cloud.js`/`social.js`). **Regras novas só valem após `firebase deploy --only firestore:rules`** (sem login neste ambiente). (2) Nível/papel é por loja (`papelLoja`), 'verificado' global não dá nível em loja alheia; gestor da loja grava papéis da própria loja. (3) Base comercial nas regras: `contas/pedidos/eventos_pagamento/planos`, escrita só do servidor, cliente lê o seu; `assinaturaOk` preparada mas NÃO ativa (loja atual não trava). (4) Tela Plano aditiva em Minha conta (`app/js/v196-plano.js`), estados interno/pendente/pago/recusado/vencido, botão placeholder desabilitado. (5) Textos: privacidade/termos sem 'interno e gratuito', e-mail stok99.app@gmail.com, sem 'Grupo Ferreira S/A'; preço/cancelamento/responsável marcados pendentes; chaves `lojasg.estoque99.*` intactas. (6) `functions/` com Mercado Pago simulado (pedido/preferência, assinatura de webhook, idempotência, estorno), sem deploy/credenciais/Blaze — passos em `functions/README.md`. Teste `v196_test`. Depende do dono: titularidade/acordo, preço, Blaze, conta Mercado Pago. |

Os workflows one-shot `apply-*.yml` foram apagados na v89 (podiam regredir o site); o que vale no ar é o `index.html` + `sw.js` publicados.

### Pendências abertas e regras que ainda valem

0. **IA removida na v121** — não reintroduzir assistente, agentes, piloto automático nem chaves de IA sem pedido do dono.
6. **Código dividido (v135):** `app/js/<bloco>.js` e `app/css/<bloco>.css` (`grep -l` em `app/` acha o bloco). Arquivo novo: `<script src="app/js/novo.js?v=N">` no `index.html` na posição certa + nome no `APP_FILES` do `sw.js`. O `<head>` e o boot continuam inline.
8. **Testes** — rodar `bash tests/run.sh` antes de publicar; cobrir admin delete e reset de senha se possível.
9. **Não reintroduzir** — injeção de HTML pelo SW (`injectPatch` / `account-id-patch.js`); isso quebrou o app (SyntaxError).
11. **Visual** — desde a v122 sem efeitos pesados (sem S de partículas, grade Tron, rastros, holograma, "Pausar animação", preferência Efeitos; música removida). Ficam vidro, cores do tema e transições simples; respeita "menos movimento" (exceto a abertura, v146).
12. **Conferência / limpeza:** limpeza do IndexedDB `estoque99-conf` ainda não existe. Nova limpeza geral em todos os aparelhos = subir a época do `v126-reset-js` (`r127`). Não mexer nos stashes do git.
14. **Ainda abertos:** campos de data/hora no formato do navegador. **Web Push (v193):** código pronto; falta o dono pôr no ar o Worker (`push-worker/README.md`: conta Cloudflare grátis, `wrangler secret put VAPID_PRIVATE`/`VAPID_PUBLIC`, `wrangler deploy`), colar o endereço em `PUSH_URL` (`app/js/v193-push.js`) e `firebase deploy --only firestore:rules`. Sem isso os avisos continuam só com o app aberto. ("(s)" fora do DOM: notificação do sistema corrigida na v168.)
15. **Testes que oscilam (v168):** `v162_test` mede CPU do vigia com poucos ciclos (3,5–4,2 ms contra o limite 3,5 ms na máquina de teste; passou na suíte); `v137_test` só com carga. Não são bug do app; se o vigia ficar acima de 3,5 ms no iPhone real, decidir com o dono se o limite muda.

**Conferir em aparelho real** (detalhes em `docs/HISTORICO.md`):
- v195: na conferência física de uma NF com XML, digitar quantidade recebida diferente da esperada e ver a prévia (faltam/sobram) antes de salvar; idem ao mudar os Volumes da NF.
- v194: navegar só com teclado (Tab) no PC e ver o anel branco/vermelho em botões e links; no Windows, conferir com alto contraste ligado.
- v193: depois do Worker no ar, ligar avisos no iPhone (app da Tela de Início) e no PC; Testar aviso com o app fechado; tocar no aviso abre a tela certa.
- v140/v141: abertura (quadradinhos → S) fluida no iPhone; "Entrar" com som; teclado/VoiceOver só alcançam o botão.
- v142: coletor Eyoyo real (iPhone por Bluetooth, PC por USB); sufixo Enter/Tab; intervalo < 60 ms (senão aumentar `KBD_GAP` no `conf.js`).
- v143: etiqueta da demanda e cartão "Demandas do estoque" no iPhone (teclado, `<datalist>`).
- v144: Compartilhar com banner no WhatsApp; colar no Outlook do PC; ativar FormSubmit em stok99.app@gmail.com.
- v145: lista de notas compacta no iPhone (5–6 por tela, toque, VoiceOver).
- v146: botão "Entrar" vermelho e abertura animada com "menos movimento" no PC/iPhone do dono.
- v147: e-mail único e perfil único em aparelhos reais.
- v148: chat/sync só pela nuvem no PC da loja (antivírus) e no iPhone.
- v149: campo da conversa acima do teclado no iPhone (Safari e app da tela inicial), sem a tela balançar.
- v150–v153: cartões escuros, título do Início, filtros das Notas e plano no WhatsApp/Outlook reais.
- v154: aba pisca (título + bolinha vermelha) no PC da loja (Chrome/Edge).
- v155: botão de clipe e Baixar no iPhone; antivírus do PC deixa baixar.
- v156: imprimir no PC da loja (impressora real) e no iPhone (AirPrint); avisos de alteração no iPhone real (cápsula abaixo do topo) e aba piscando no PC.
- v157: gesto de deslizar para voltar no iPhone (app da tela inicial) e botão voltar do Android; "‹ Voltar" no topo das telas.
- v158: ativar o FormSubmit em cada e-mail de conta (1º envio); vida no iPhone real (fluidez, cores).
- v159: logo novo no ícone da tela inicial do iPhone (reinstalar o atalho se o ícone antigo ficar) e na aba do PC; abertura com o S novo fluida no iPhone.
- v160: visualizador no iPhone real (pinça, toque duplo, deslizar, gesto de voltar fecha) e Baixar foto no Safari/app da tela inicial.
- v161: animação do mouse no PC da loja (Chrome/Edge): brilho fluido, sem pesar; nada aparece no iPhone/tablet.
- v162: auto-reparo no PC da loja e no iPhone real: ver em Dados → "Auto-reparo" o que foi reparado; nada piscando nem pulando; avisar o que repete para corrigir de vez.
- v163: aba piscando no PC do dono (Windows com efeitos de animação desligados): usar Preferências → "Testar aba piscando"; janela atrás de outra e minimizada; faixa "ResizeObserver loop" não aparece mais no iPhone.
- v164: visual novo (sistema de design) no PC da loja e no iPhone real nos 3 temas: textos legíveis, botões de 44 px, nada cortado; dizer o que ainda parece amador para a v165.
- v165: visual novo tela por tela no iPhone e no PC da loja (3 temas); chat com balões no iPhone (cauda, "Lida por", teclado); cores da paleta nova (gráficos do Painel, banner do WhatsApp/Outlook).
- v166: nome **StoK** no iPhone e no PC da loja (abertura, tela de entrar, menu, aba do navegador, WhatsApp/Outlook/impressão); no iPhone o nome do atalho da tela inicial só muda ao adicionar o atalho de novo; colar de novo os `apps-script/*.gs` no Apps Script para os e-mails e a planilha dizerem StoK.
- v167: chat no iPhone real (lista de conversas, chat da equipe, conversa privada/grupo, com e sem teclado): nada cortado à direita, balões largos, texto 17 px; dizer se ainda parece apertado.
- v168: ativar uma conta pelo link de acesso no iPhone real e ver no Início "Dados da loja na nuvem" logo depois (sem esperar 1 minuto); chat privado/grupo dessa conta chegando.
- v169: chat da equipe no iPhone real e no PC da loja comparado com o print (foto/nome/cargo/coroa, cartão "Aviso importante", PDF, campo); logo + StoK na barra de cima do celular; Demandas do estoque no iPhone (rótulo em cima, campo inteiro). Dizer o que ainda não ficou igual.
- v170: Início no iPhone real comparado com a arte (logo, foto do galpão, S, cores em qualquer tema); chat em tela cheia no iPhone (Safari e app da tela inicial): cabeçalho no topo, campo acima do teclado, botão ⋯; dizer o que ainda difere.
- v171: abrir o app no iPhone (também como app da tela inicial, com Pouca Energia) e voltar do segundo plano: o Início aparece inteiro em até 1,5 s, sem ficar só o S.
- v172: Início voltou ao visual da v169 no iPhone (aparece inteiro e responde ao toque); a arte da v170 só volta depois de testada no iPhone.
- v173: topo do iPhone com logo, StoK / ESTOQUE 99, busca, sino e perfil sem nada por cima de nada.
- v174: app todo preto e vermelho no iPhone e no PC (todas as telas e o chat); dizer onde ainda aparece outra cor ou texto difícil de ler.
- v192: logo opção A no ícone da tela inicial do iPhone (readicionar o atalho), na aba do PC, menu, entrar, bloqueio e abertura.
- v191: interior novo no iPhone real e no PC da loja (cartões, botões, listas, chat).
- v190: visual da landing (sem logo 3D) fluido no iPhone real (Safari e app da tela inicial) e no PC da loja; "Conheça o StoK" abre a landing e "Abrir o StoK" volta ao app; offline o app abre normal.
- v182: bloqueio no PC da loja: Ctrl+L, sem uso 5 min, minimizar > 30 s; Windows Hello no PC real; confirmar que por AnyDesk/RDP o Hello não abre.
- v181: chat temporário no iPhone/PC reais (aviso, relógio, mensagem some 48 h depois de lida por todos); **deploy das regras** `firebase deploy --only firestore:rules` para quem não é autor apagar na nuvem.
- v180: câmera da conferência no iPhone real com o polyfill (EAN, Code128 da DANFE, QR); busca do topo com erro de digitação.
- v179: preencher o e-mail do faturamento (dono vai mandar) e testar "Abrir no e-mail" no iPhone/Outlook do PC.
- v178: efeitos novos (toque, transições, Brilho premium) fluidos no iPhone real; anel do mouse e luz no cartão no PC da loja; Preferências só com o que vale.
- v177: som de login logo ao abrir/tocar em "Entrar" no iPhone real (Safari e app da tela inicial) e no PC; abertura só com o S vermelho.
- v175: botões de vidro e Voltar estilo Apple no iPhone real (fluidez do blur em aparelho antigo; se pesar, trocar `--g75-blur` por fundo mais forte) e no PC da loja; relatório diário chegando 1 vez por dia no e-mail de cada conta do aparelho (ativar o FormSubmit no 1º envio).

### Decisões pendentes do dono (v89 — não mudar sem perguntar)
- **Chat (v106/v108):** desde a v108 a mensagem que falhou fica guardada (cifrada) no aparelho; no celular Enter continua enviando (não há Shift+Enter no teclado do celular); "Sair da equipe" foi para baixo do chat. Se o dono quiser guardar as não enviadas ou Enter = nova linha no celular, mudar no `chat-js`.
- **E-mail obrigatório (v105/v107):** desde a v107 a tela tem "Agora não" (vale só para a sessão). O e-mail não é confirmado na hora (a confirmação chega pelo e-mail da nuvem, como antes).
- **Apagar mensagem do chat para todos (v109):** feito com `E99D:`; aparelhos com versão antiga continuam mostrando a original.
- **Quem é gestor (v101):** só `vferreiras`/`vferrreiras` ou uid com 'S' em `verificados`. A conta "Estoque 99" (semente do PC) e contas que ganharam 'gestor' sem ser o dono viraram 'estoque'. Outro gestor = marcar o uid com `node scripts/verificar.js <uid> s`.
- **Força da senha (v110):** senha forte + PBKDF2 para contas novas; antigas migram ao trocar (prazo de 30 dias, depois obrigatória).
- **Authenticator:** v89 passou a pedir a chave anotada para recuperar; quem já tinha precisa ativar de novo. Confirmar se o dono aceita esse modelo.
- **Dados pessoais no aparelho (S15/v111):** cifrados desde a v111; ainda em claro: `cloud-email:<conta>` (os avisos com nomes por app externo saíram na v148).
- **P5 (carregar chat/perfil/sync/social/plano-aux só depois do login; agentes/autopilot: IA removida na v121):** não feito — os blocos se embrulham (`render`, `authEnter`) na ordem do HTML; mudar a ordem pode quebrar. Fazer com testes dedicados.
- **Equipe só pela nuvem (v148):** o papel vem de `papeis/{uid}` (gestor confirma); quem entra só com o código fica no nível auxiliar. Aparelhos ≤v147 não conversam mais com a equipe.
- **Música ambiente:** removida na v122 (pedido do dono). Fica só o som de abertura/login (`e99Sting`, v118).

### Preferências do usuário (Vitor / vferreiras)

- Conta gestor: login **`vferreiras`** (nunca `vferrreiras`).
- Quer **Administração** visível e poder apagar/redefinir contas.
- Selos: removidos na v122. **Perfil voltou na v127 sem selos** (foto/nome no chat e na Equipe, "Ver perfil").
- **Contas só pelo gestor (v127):** ninguém cria conta pela tela de entrar; o gestor cria e manda um link de acesso de uso único.
- **Auxiliar (v127):** cria NFs e planos, edita os que criou, usa o chat e o perfil; não exclui nada.
- **Regra permanente de design:** em qualquer mudança de design, preservar o **logo vigente** (desde a v192: **opção A** — S de duas caixas empilhadas, preto sobre quadrado vermelho, `icons/stok.svg` / `docs/logos/v191/opcao-a.svg` + `marca-a.svg`; v188/v189: S de prateleiras com cortes; antes v159 opção 1, "Prateleira" — S de prateleiras com caixas; menu, tela de entrar, ícones e S da abertura). Só o dono troca o logo (exceção dele na v158/v159, via `scripts/aplicar-logo.mjs`).
- Quer o app com aparência profissional de empresa global; tokens `--p-*` em `app/css/v164-pro.css` (guia em `docs/design-referencias.md`), cores em `app/css/v165-cores.css` (guia em `docs/paleta.md`).
- Nome do app: **StoK** (S e K maiúsculos). Não usar "Lojas G" em nenhum texto do app (desde a v166); chaves `lojasg.estoque99.*` e o e-mail @lojasg.com.br continuam (são técnicos).
- Quer que **qualquer mudança** seja comunicada ao Claude **automaticamente** via este arquivo.
- Dados sensíveis ficam no aparelho; nuvem só com blob já cifrado quando houver.

### Como avisar o Claude da próxima vez

1. Atualizar a linha da última versão e a lista de pendências nesta seção. **A cada versão nova, a linha anterior sai do CLAUDE.md e vai para `docs/HISTORICO.md`** (tabela de versões); o CLAUDE.md fica só com a última.
2. Commit com mensagem clara (`docs: briefing Claude — vXX …`).
3. Se a mudança for grande, acrescentar 3–5 linhas em “O que o Claude precisa melhorar”.

> **v184 (06/12/2026):** a versão antiga "Lojas G" entrou no `main` pelo PR #2 (`upgrade/sync-e-split`, cache v183) e sobrescreveu o GitHub Pages. Por ordem do dono ("a única versão que deve existir é a StoK"), o `main` recebeu a árvore inteira do StoK (v184), o branch `upgrade/sync-e-split` foi apagado e o Pages voltou ao StoK. Nunca mesclar a versão Lojas G de novo.
