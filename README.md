# StoK · Estoque 99

App web de estoque: notas fiscais, conferência de volumes pela câmera, plano de ação, corredores, equipe, alertas de prazo e chat da equipe.
Funciona no **computador**, no **iPhone/iPad** e no **Android**, inclusive sem internet, e pode ser instalado na tela inicial.

- **No ar:** https://vferreiras.github.io/ESTOQUE-G/
- **Versão atual:** 200 (aba "Minha loja" na navegação principal para toda a equipe, só leitura e sem cobrança; sobre a v199 do plano A aprovado como configuração do servidor e a v196 da base SaaS inerte).

## Como funciona

- **Contas no aparelho.** Cada conta fica salva e cifrada no próprio navegador (AES-GCM + PBKDF2). Não há servidor central de estoque.
- **Contas só pelo gestor.** O dono faz o "Primeiro acesso" no aparelho vazio. Depois, o gestor cria cada conta (auxiliar ou estoque) e envia um link de acesso de uso único.
- **Equipe sincronizada.** NFs, planos, corredores, equipe, conferências, perfis e o chat vão para os outros aparelhos da equipe, cifrados com o código da equipe.
- **Nuvem opcional (Firebase).** Serve para trazer a conta para outro aparelho e recuperar a senha pelo e-mail.
- **Senha perdida:** código de recuperação (mostrado ao criar a conta) ou e-mail.

## Telas

Início · Plano de ação · Painel · Equipe · Corredores · Notas fiscais (com conferência por câmera) · Dados e ajuda · Alertas · Chat · Minha loja · Administração (gestor) · Perfil · Minha conta.
Tema escuro (preto e vermelho).

## Para desenvolver

- O código fica em `index.html` (head e boot) + `app/js/` e `app/css/` (blocos do app), mais `sw.js` (funciona sem internet), `manifest.webmanifest`, `privacidade.html`, `termos.html`, `vendor/` e `icons/`. As regras do projeto estão no `CLAUDE.md`.
- Testes: `bash tests/run.sh` (servidor local, serviço de mensagens falso e emulador do Firebase). Um teste só: `bash tests/run.sh v182_bloqueio_test`.
- Publicar: subir a versão com `node scripts/bump-version.mjs <N>` (meta do `index.html` e do `robo.html`, `CACHE` do `sw.js` e `?v=` dos arquivos `app/`), rodar os testes, enviar ao branch `claude/mobile-desktop-compatibility-tkbd2w` (GitHub Pages) e `npx firebase-tools deploy --only hosting`.
- O histórico detalhado de cada versão está em `docs/HISTORICO.md` (a última versão fica no `CLAUDE.md`).

© 2026 StoK · Estoque 99. Todos os direitos reservados.

<!-- v200 aba Minha loja na navegação principal para todos (decisão do dono) -->
