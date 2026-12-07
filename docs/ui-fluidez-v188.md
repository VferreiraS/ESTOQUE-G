# UI e fluidez — pesquisa em projetos do GitHub (v188)

Pedido do dono: nova UI conceitual com novo logotipo/ícone e efeitos
("acho ele muito estático"), procurando projetos do GitHub que oferecem
ajuda com UI e fluidez. Regras: só MIT/Apache/BSD com atribuição se incluir
código de terceiros; leve para celular e offline/PWA; sem CDN.

## Projetos avaliados

| Projeto | Licença | Para que serve | Decisão |
|---|---|---|---|
| formkit/auto-animate | MIT | Transições automáticas de listas (entrar/sair/mover), ~3,2 KB gzip, respeita `prefers-reduced-motion` | **Inspiração** (entrada escalonada de cartões/listas). Não incluído: o efeito cabe em CSS/WAAPI nativos pequenos, sem dependência nova no PWA offline. |
| juliangarnier/anime (Anime.js) | MIT | Motor de animação/timeline para DOM/SVG | Descartado: pesado para o uso (só entradas e press); WAAPI nativo resolve. |
| motiondivision/motion (Motion) | MIT (núcleo) | Animação de UI com springs/gestos, foco em React | Descartado: orientado a React; o StoK é JS puro e o ganho não compensa o peso. |
| greensock/GSAP | Licença própria (não OSI) | Timelines e scroll-driven profissionais | Descartado: licença fora de MIT/Apache/BSD e peso (~27 KB gzip o núcleo). |
| animate-css/animate.css | Hippocratic 2.1 | Classes CSS prontas de animação | Descartado: licença fora de MIT/Apache/BSD. |
| lucide-icons/lucide | ISC (parte derivada do Feather, MIT) | Ícones de linha consistentes | Descartado nesta rodada: fora da lista MIT/Apache/BSD e trocar todos os ícones internos é outra rodada; o logo/ícone novo é desenho próprio. |

## O que entrou na v188

- Nenhum código de terceiros incluído (logo, CSS e JS próprios), logo sem
  atribuição/licença nova no repositório.
- `app/css/v188-ui.css`: respiro, títulos mais fortes, cartões com menos
  borda e mais contraste, indicador do item ativo, foco visível, entrada
  animada, press ao tocar, microanimação do logo e diálogos suaves.
- `app/js/v188-efeitos.js`: entrada escalonada (até 14 blocos) ao trocar de
  tela, respeitando `prefers-reduced-motion`, tela de login e bloqueio do
  PC (v182); animação nunca deixa conteúdo invisível.
- Novo logotipo/ícone: S formado por três prateleiras com cortes de
  corredor, vermelho sobre fundo escuro; fonte em `docs/logos/v188.svg` e
  `docs/logos/v188-marca.svg`, PNGs `-v188` gerados (aguardando upload: a ferramenta de publicação só aceita texto UTF-8; até lá manifest/apple-touch seguem nos PNGs `-v159` e o favicon é o SVG novo).
