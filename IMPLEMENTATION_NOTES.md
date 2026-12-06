# Estoque 99 — Notas da implementação (branch `upgrade/sync-e-split`)

Data: 05/12/2026. Trabalho local apenas — **nada foi enviado ao GitHub, nada
publicado, nenhum projeto Firebase criado**. Base: `main` @ `0bd64c0`.

## O que foi feito

### Fase 1 — Sincronização (`js/sync.js` + `firestore.rules`)
- Sincronização do mesmo blob criptografado via Firebase Firestore (plano
  Spark, gratuito), um documento por conta (`stores/{sha256-hex-do-login}/sync/current`).
- `revision` + `updatedAt` + `deviceId`/`deviceName` como metadados (fora do blob).
- Fila offline com debounce de 2 s, retomada ao voltar online; indicador de
  status ao lado do aviso de salvamento (`renderStorage`).
- Conflito: nunca sobrescreve em silêncio. A cópia da nuvem fica guardada em
  `localStorage` e aparece uma tela com 3 opções (manter a minha / usar a da
  nuvem / exportar as duas). Ganchos: `authPersist` (após salvar),
  `authEnter` (após entrar) e `renderStorage` (indicador) — no mesmo estilo
  de camadas que o app já usa (`renderBeforeUpgrade`, etc.).
- Configuração do Firebase: placeholder `FIREBASE_CONFIG_PLACEHOLDER = null`
  no começo de `js/sync.js`. Sem ela, a sincronização fica desligada e o app
  funciona exatamente como antes (status "Sync: não configurada").
- SDK do Firebase (compat 10.14.1) é carregado sob demanda, só quando há
  configuração — sem config, nenhuma requisição externa a mais é feita.

### Fase 2 — Divisão do `index.html` (846 KB → 135 KB)
- `css/`: `base.css` (17 blocos), `theme.css` (visual-effects, soft-gold-theme,
  dark-theme), `mobile.css` (mobile-edition, device-compat),
  `vendor/flatpickr.css`. Ordem de carregamento: base → vendor → theme → mobile.
- `js/vendor/`: `zxing.js`, `fuse.js`, `flatpickr.js`, `flatpickr-pt.js`
  (bibliotecas, intactas).
- `js/`: `theme.js`, `app.js`, `alerts.js`, `assistant.js`, `plans.js`,
  `auth.js`, `nfs.js`, `consultas.js`, `sound.js`, `ai.js`, `learn.js`,
  `sync.js`, `effects.js`, `device.js` — todos clássicos com `defer`, na
  mesma ordem de execução do original.
- `sw.js`: cache `estoque99-v2` → `estoque99-v183` (versão 183), com todos os arquivos novos
  no `CORE`. `.github/workflows/pages.yml`: passa a copiar `css/` e `js/`.
- `manifest.webmanifest`, `start_url`, `scope` e metas da Apple: intocados.

## Desvios do plano (decisões técnicas, com motivo)

1. **Arquivos JS por camada, não por assunto.** O plano sugeria agrupar
   funções por assunto (ex.: todo o NF em `nfs.js`, assistente+IA+aprendizado
   em `assistant.js`), mas as funções estão entrelaçadas com declarações de
   execução imediata (`$('editor').onsubmit`, `render = function...`,
   `authEnter = function...`) e redefinições em camadas que dependem da
   ordem exata. Reagrupar exigiria reescrever. O fatiamento foi **contíguo**,
   nas marcas de seção, preservando a ordem — e verificado byte a byte (o
   script principal reconstrói exatamente a partir dos 10 arquivos).
2. **Fotos dos planos: guarda de tamanho, não remoção do blob.** O plano
   sugeria tirar as fotos do blob sincronizado na v1, mas isso exigiria um
   repositório de fotos por aparelho + merge — complexidade da Fase 3 — e
   arriscaria apagar fotos ao baixar uma versão sem elas. Na v1, o blob
   completo sincroniza; se passar de ~950 KB, a sincronização **pausa com
   aviso** em vez de apagar qualquer coisa.
3. **Dois blocos ficaram inline no `index.html`:** o handler
   `window.onerror` (precisa existir antes dos scripts diferidos rodarem,
   para mostrar o aviso de erro na tela de boot) e o bloco de licenças
   `type="text/plain"` (é dado, não código).
4. **`nfs.js` cobre recebimento/câmera/agenda/métricas/CSV** (camada de
   recebimento); as funções de XML/DANFE ficam em `app.js`, porque estão
   entrelaçadas com o núcleo de editores. `consultas.js` cobre
   ViaCEP/BrasilAPI + os wrappers de integração.

## Testes feitos (05/12/2026, cópia local)

- `node --check` em todos os arquivos JS (`js/*.js`, `js/vendor/*.js`,
  `sw.js`): OK, sem erro de sintaxe.
- Verificação automática da divisão (`/tmp/split.py`): script principal
  reconstrói byte a byte; demais scripts preservados inteiros; os 23 blocos
  CSS originais estão todos nos arquivos novos.
- Teste em navegador emulado (jsdom) servindo a cópia por HTTP local:
  - versão dividida carrega sem erros de console/página; tela de login
    aparece com o mesmo texto da versão original;
  - criar conta de teste (login `teste-sync`, senha de teste) e entrar:
    OK; salvar uma tarefa: OK; `localStorage` com a conta criptografada
    (formato `estoque99-conta-v1`, `revision` 1 → 2 após salvar);
  - `Estoque99Sync.status()` = `not-configured`, status "Sync: não
    configurada" ao lado do aviso de salvamento; nenhuma requisição ao
    Firebase é feita sem configuração;
  - mesmos testes na versão original (baseline): mesmos resultados,
    mesmos textos — nenhuma regressão observada no fluxo de login/salvar.
- Testes de unidade (Node) das funções puras de `sync.js`:
  `compareRevisions` (upload/download/conflict/in-sync) e `isTooBig`
  (limite 950.000 bytes): OK.

## NÃO testado (limitação conhecida)

- **Navegador real (Chrome/Safari):** a instalação do Chromium via
  Playwright falhou (download bloqueado + aprovação expirada) e não foi
  tentada de novo. Antes de publicar, testar em aparelho real: instalar no
  iPhone (Safari → Tela de Início) e no Android, login, export/import,
  câmera de NF, modo avião e atualização de uma instalação antiga.
- **Sincronização real com o Firebase:** sem projeto criado, não há como
  testar o envio/download/conflito de verdade. Testar com uma conta-cópia
  de teste antes de ligar para a equipe (ver "Para publicar" abaixo).
- **Service worker em navegador real:** o `sw.js` v3 só foi verificado por
  sintaxe. Confirmar que a instalação antiga atualiza para o cache v3.

## Para publicar (ordem)

1. Decidir as pendências do plano (§8): conta Google do Firebase; senha
   compartilhada vs. login por pessoa; quem edita vs. só vê; o que acontece
   quando alguém sai da equipe; onde a senha fica guardada; data do go-live.
2. Em CADA aparelho: Exportar conta protegida + backup JSON.
3. Criar o projeto Firebase (Spark), Firestore em produção, login anônimo,
   colar a config em `js/sync.js`, publicar `firestore.rules`.
4. Testar com uma conta-cópia de teste em 2 aparelhos (modo avião,
   edição simultânea, troca de senha).
5. Revisar este branch (`git diff main...upgrade/sync-e-split`), fazer push
   e merge na `main`. O deploy do Pages é automático.
6. Rollout: Vitor sozinho por 1 semana → Leonardo → demais. Avisar a equipe
   para fechar e reabrir o app após a publicação.
